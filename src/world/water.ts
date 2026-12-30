import { Color, PlaneGeometry, Vector4, type ShaderMaterial } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { noiseGLSL } from './glsl';

const RIPPLES = 10;

/** Still water that mirrors the city, and answers the pointer with rings. */
export function createWater(width: number, depth: number, resolution: number) {
  const reflector = new Reflector(new PlaneGeometry(width, depth), {
    textureWidth: resolution,
    textureHeight: resolution,
    multisample: 0,
    clipBias: 0.003,
    color: 0xffffff,
    shader: {
      name: 'NightWater',
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        uTime: { value: 0 },
        uDeep: { value: new Color('#04191a') },
        uTint: { value: new Color('#b9e4e2') },
        uRipples: { value: Array.from({ length: RIPPLES }, () => new Vector4(0, 0, -100, 0)) },
      },
      vertexShader: /* glsl */ `
        uniform mat4 textureMatrix;
        varying vec4 vUv;
        varying vec3 vWorld;
        void main() {
          vUv = textureMatrix * vec4(position, 1.0);
          vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 color, uDeep, uTint;
        uniform sampler2D tDiffuse;
        uniform float uTime;
        uniform vec4 uRipples[${RIPPLES}];
        varying vec4 vUv;
        varying vec3 vWorld;
        ${noiseGLSL}

        vec2 slope(vec2 p) {
          vec2 a = p * vec2(0.55, 1.5) + vec2(uTime * 0.10, uTime * 0.34);
          vec2 b = p * vec2(1.7, 3.6) - vec2(uTime * 0.16, uTime * 0.42);
          float e = 0.12;
          float ha = vnoise(a), hb = vnoise(b);
          return vec2(vnoise(a + vec2(e, 0.0)) - ha, vnoise(a + vec2(0.0, e)) - ha) / e
               + vec2(vnoise(b + vec2(e, 0.0)) - hb, vnoise(b + vec2(0.0, e)) - hb) / e * 0.45;
        }

        void main() {
          vec2 n = slope(vWorld.xz) * 0.55;
          for (int i = 0; i < ${RIPPLES}; i++) {
            vec4 ring = uRipples[i];
            vec2 d = vWorld.xz - ring.xy;
            float len = length(d) + 0.0001;
            float age = uTime - ring.z;
            float front = age * 5.0;
            float wave = exp(-abs(len - front) * 0.9) * exp(-age * 1.15) * ring.w;
            n += (d / len) * sin((len - front) * 3.4) * wave * 1.6;
          }

          vec3 toEye = cameraPosition - vWorld;
          float far = length(toEye);
          float grazing = 1.0 - clamp(toEye.y / far, 0.0, 1.0);

          vec2 uv = vUv.xy / vUv.w;
          vec2 shift = n * vec2(0.010, 0.030) * mix(1.25, 0.55, smoothstep(10.0, 90.0, far));
          vec3 mirror = vec3(0.0);
          float total = 0.0;
          for (int i = 0; i < 6; i++) {
            float k = float(i) / 5.0;
            float w = 1.0 - k * 0.72;
            vec2 at = uv + shift * (1.0 + k * 0.7) + vec2(0.0, k * 0.020);
            mirror += texture2D(tDiffuse, clamp(at, 0.001, 0.999)).rgb * w;
            total += w;
          }
          mirror /= total;

          float fresnel = mix(0.30, 0.92, pow(grazing, 5.0));
          vec3 water = mix(uDeep, mirror * uTint, fresnel);
          gl_FragColor = vec4(water * color, 1.0);
        }
      `,
    },
  });

  const { uniforms } = reflector.material as ShaderMaterial;
  let next = 0;
  return {
    mesh: reflector,
    uniforms,
    /** Drops a ring at a point on the surface. */
    touch(x: number, z: number, strength = 1) {
      (uniforms.uRipples.value as Vector4[])[next].set(x, z, uniforms.uTime.value as number, strength);
      next = (next + 1) % RIPPLES;
    },
  };
}
