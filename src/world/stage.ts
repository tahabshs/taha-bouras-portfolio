import {
  Color, HalfFloatType, Mesh, NoToneMapping, Texture, Vector2, WebGLRenderer, WebGLRenderTarget, type Object3D, type PerspectiveCamera, type Scene,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export interface Frame {
  time: number;
  delta: number;
  pointer: { x: number; y: number; active: boolean };
}

export interface StageScene {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  /** Bloom strength for this scene. */
  bloom: number;
  /** Fades the picture to one exact page colour, so a scene can end inside a section. */
  readonly flat?: { color: Color; amount: number };
  /** Called once, when the renderer is ready. */
  prepare?(renderer: WebGLRenderer): void;
  resize(width: number, height: number): void;
  update(frame: Frame): void;
  dispose(): void;
}

/** Last step of every frame: soft highlights, vignette, grain, and the fade to page colour. */
const gradeShader = {
  name: 'Grade',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uFlat: { value: new Color() },
    uFlatAmount: { value: 0 },
    uAspect: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uFlatAmount, uAspect;
    uniform vec3 uFlat;
    varying vec2 vUv;
    float grain(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * 0.1031 + fract(uTime * 7.13));
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }
    void main() {
      vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.0);
      vec3 over = max(c - 0.6, 0.0);
      c = min(c, 0.6) + 0.4 * (1.0 - exp(-over / 0.4));
      vec2 d = (vUv - 0.5) * vec2(min(uAspect, 1.4), 1.0);
      c *= 1.0 - 0.42 * smoothstep(0.35, 0.95, length(d)) * (1.0 - uFlatAmount);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (grain(gl_FragCoord.xy) - 0.5) * 0.030 * (1.0 - uFlatAmount);
      vec4 flatColour = sRGBTransferOETF(vec4(uFlat, 1.0));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, flatColour.rgb, uFlatAmount);
    }
  `,
};

/** Lets the browser draw a frame between two pieces of heavy work. */
export const breathe = () => new Promise<void>((resolve) => window.setTimeout(resolve, 14));

/** One canvas behind the page. It draws whichever scene the visitor is standing in. */
export class Stage {
  readonly renderer: WebGLRenderer;
  readonly pointer = { x: 0, y: 0, active: false };
  readonly pointerTarget = new Vector2();
  onFrame?: () => void;

  private readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly bloomPass: UnrealBloomPass;
  private readonly grade: ShaderPass;
  private active: StageScene | null = null;
  private width = 1;
  private height = 1;
  private pixelRatio: number;
  private readonly maxRatio: number;
  private time = 0;
  private last = 0;
  private frameId = 0;
  private slowFrames = 0;
  private fastFrames = 0;

  constructor(canvas: HTMLCanvasElement, readonly quality: 'high' | 'low') {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.toneMapping = NoToneMapping;
    // Asking for compile errors makes the browser wait; only useful while developing.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.maxRatio = quality === 'high' ? 1.75 : 1.4;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.maxRatio);

    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: quality === 'high' ? 4 : 2 });
    this.composer = new EffectComposer(this.renderer, target);
    this.renderPass = new RenderPass(undefined as unknown as Scene, undefined as unknown as PerspectiveCamera);
    this.bloomPass = new UnrealBloomPass(new Vector2(256, 256), 0.5, 0.6, 0.9);
    this.grade = new ShaderPass(gradeShader);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.grade);
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.applySize();
    this.active?.resize(width, height);
  }

  private applySize(): void {
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(this.width, this.height);
    this.grade.uniforms.uAspect.value = this.width / this.height;
  }

  show(scene: StageScene | null): void {
    if (scene === this.active) return;
    this.active = scene;
    if (!scene) {
      this.stop();
      return;
    }
    scene.resize(this.width, this.height);
    this.renderPass.scene = scene.scene;
    this.renderPass.camera = scene.camera;
    this.start();
  }

  /** Compiles shaders and uploads textures ahead of time, so entering a scene does not stutter. */
  async warm(scene: StageScene): Promise<void> {
    scene.prepare?.(this.renderer);
    scene.resize(this.width, this.height);
    scene.update({ time: this.time, delta: 0, pointer: this.pointer });
    // Shader variants depend on where they draw, so compile for the buffer that is really used.
    this.renderer.setRenderTarget(this.composer.renderTarget1);
    const compiled = this.renderer.compileAsync(scene.scene, scene.camera);
    this.renderer.setRenderTarget(null);
    await compiled;
    await this.upload(scene.scene);
    await this.rehearse(scene);
  }

  /** Sends the textures to the graphics card one by one, so no single frame has to wait for all of them. */
  private async upload(scene: Scene): Promise<void> {
    const textures = new Set<Texture>();
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      for (const material of [object.material].flat()) {
        for (const value of Object.values(material)) if (value instanceof Texture && value.image) textures.add(value);
      }
    });
    for (const texture of textures) {
      this.renderer.initTexture(texture);
      await breathe();
    }
  }

  /**
   * Draws the scene once where nobody sees it. The graphics driver finishes a shader on its
   * first use, so the objects take turns: a few per frame, and more when they turn out cheap.
   */
  private async rehearse({ scene, camera }: StageScene): Promise<void> {
    const culled: Object3D[] = [];
    const hidden: Object3D[] = [];
    const actors: Array<{ object: Object3D; mask: number }> = [];
    scene.traverse((object) => {
      if (object.frustumCulled) culled.push(object);
      if (!object.visible) hidden.push(object);
      if ('material' in object) actors.push({ object, mask: object.layers.mask });
    });
    culled.forEach((object) => (object.frustumCulled = false));
    hidden.forEach((object) => (object.visible = true));
    actors.forEach(({ object }) => (object.layers.mask = 0));

    let count = 1;
    for (let i = 0; i < actors.length; ) {
      const turn = actors.slice(i, i + count);
      i += count;
      const begin = performance.now();
      turn.forEach(({ object, mask }) => (object.layers.mask = mask));
      this.renderer.setRenderTarget(this.composer.renderTarget1);
      this.renderer.render(scene, camera);
      this.renderer.setRenderTarget(null);
      turn.forEach(({ object }) => (object.layers.mask = 0));
      count = performance.now() - begin < 7 ? Math.min(count * 2, 32) : 1;
      await breathe();
    }

    actors.forEach(({ object, mask }) => (object.layers.mask = mask));
    const { scene: activeScene, camera: activeCamera } = this.renderPass;
    this.renderPass.scene = scene;
    this.renderPass.camera = camera;
    this.composer.renderToScreen = false;
    this.composer.render(0);
    this.composer.renderToScreen = true;
    this.renderPass.scene = activeScene;
    this.renderPass.camera = activeCamera;
    culled.forEach((object) => (object.frustumCulled = true));
    hidden.forEach((object) => (object.visible = false));
  }

  start(): void {
    if (this.frameId || !this.active) return;
    this.last = performance.now();
    this.frameId = requestAnimationFrame(this.loop);
  }

  stop(): void {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
  }

  private readonly loop = (now: number): void => {
    this.frameId = requestAnimationFrame(this.loop);
    const elapsed = now - this.last;
    this.last = now;
    // The first frame can carry a time from before `start`, and time must not run backwards.
    this.tick(Math.min(Math.max(elapsed, 0) / 1000, 0.05));
    this.adapt(elapsed);
  };

  /** Advances and draws one frame. */
  tick(delta: number): void {
    const scene = this.active;
    if (!scene) return;
    this.time += delta;
    const follow = 1 - Math.exp(-delta * 5);
    this.pointer.x += (this.pointerTarget.x - this.pointer.x) * follow;
    this.pointer.y += (this.pointerTarget.y - this.pointer.y) * follow;
    scene.update({ time: this.time, delta, pointer: this.pointer });
    this.bloomPass.strength = scene.bloom;
    this.grade.uniforms.uTime.value = this.time % 10;
    this.grade.uniforms.uFlatAmount.value = scene.flat?.amount ?? 0;
    if (scene.flat) (this.grade.uniforms.uFlat.value as Color).copy(scene.flat.color);
    this.composer.render(delta);
    this.onFrame?.();
  }

  /** Lowers the resolution on slow machines, and raises it again when there is room. */
  private adapt(elapsed: number): void {
    if (elapsed > 200) return;
    this.slowFrames = elapsed > 24 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 0.5);
    this.fastFrames = elapsed < 13 ? this.fastFrames + 1 : 0;
    const ceiling = Math.min(window.devicePixelRatio || 1, this.maxRatio);
    if (this.slowFrames > 30 && this.pixelRatio > 0.75) {
      this.pixelRatio = Math.max(0.75, this.pixelRatio * 0.82);
    } else if (this.fastFrames > 600 && this.pixelRatio < ceiling) {
      this.pixelRatio = Math.min(ceiling, this.pixelRatio * 1.15);
    } else {
      return;
    }
    this.slowFrames = this.fastFrames = 0;
    this.applySize();
  }

  dispose(): void {
    this.stop();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
