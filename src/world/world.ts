import type Guitar from './guitar';
import type Library from './library';
import { Medina } from './medina';
import type Piano from './piano';
import { Stage, type StageScene } from './stage';
import type Street from './street';

/** Scenes that are built after the opening. */
type LateScene = 'piano' | 'street' | 'guitar' | 'library';
export type SceneId = 'hero' | LateScene | 'finale';

const whenIdle = (seconds: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(() => resolve(), { timeout: 900 }) : resolve()), seconds * 1000);
  });

function pickQuality(): 'high' | 'low' {
  const touch = matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency ?? 4;
  return touch || cores <= 4 ? 'low' : 'high';
}

/** Owns the 3D scenes and decides which one is on stage. */
export class World {
  readonly stage: Stage;
  readonly medina: Medina;
  piano?: Piano;
  street?: Street;
  guitar?: Guitar;
  library?: Library;

  private current: SceneId | null = null;
  private readonly progress: Record<SceneId, number> = { hero: 0, piano: 0, street: 0, guitar: 0, library: 0, finale: 0 };
  private readonly watchers = new Set<(id: SceneId) => void>();
  private readonly quality = pickQuality();
  private loading?: Promise<void>;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.stage = new Stage(canvas, this.quality);
    this.medina = new Medina(this.quality);
    this.stage.onFrame = () => {
      if (this.current) for (const watch of this.watchers) watch(this.current);
    };
    this.resize();
  }

  async ready(): Promise<void> {
    await this.stage.warm(this.medina);
  }

  /** Builds the remaining scenes while the visitor enjoys the first one. */
  loadRest(delay: number): Promise<void> {
    this.loading ??= (async () => {
      await Promise.all([document.fonts.load('40px "Dela Gothic One"'), whenIdle(delay)]);
      const waiting: LateScene[] = ['street', 'piano', 'guitar', 'library'];
      while (waiting.length > 0) {
        // Whoever jumped ahead gets the scene they are looking at first.
        const wanted = Math.max(0, waiting.findIndex((id) => id === this.current));
        const [id] = waiting.splice(wanted, 1);
        await this.build(id);
        if (this.current === id) this.show(id);
        await whenIdle(waiting.some((next) => next === this.current) ? 0 : delay / 2);
      }
    })();
    return this.loading;
  }

  private async build(id: LateScene): Promise<void> {
    if (id === 'piano') {
      const { default: Piano } = await import('./piano');
      this.piano = await this.warmed(new Piano(this.quality));
    } else if (id === 'street') {
      const { default: Street } = await import('./street');
      const street = new Street(this.quality);
      await street.hung();
      this.street = await this.warmed(street);
    } else if (id === 'guitar') {
      const { default: Guitar } = await import('./guitar');
      this.guitar = await this.warmed(new Guitar(this.quality));
    } else {
      const { default: Library } = await import('./library');
      const library = new Library(this.quality);
      await library.paint();
      this.library = await this.warmed(library);
    }
  }

  private async warmed<T extends StageScene>(scene: T): Promise<T> {
    await this.stage.warm(scene);
    return scene;
  }

  /** The scene as far as its cat is concerned, or undefined while it loads. */
  withCat(id: SceneId): Medina | Piano | Street | Guitar | Library | undefined {
    return id === 'hero' || id === 'finale' ? this.medina : this[id];
  }

  show(id: SceneId): void {
    this.current = id;
    if (id === 'hero' || id === 'finale') this.medina.view = id;
    const scene = this.withCat(id);
    this.canvas.style.visibility = scene ? 'visible' : 'hidden';
    if (!scene) void this.loadRest(0);
    this.applyProgress(id);
    this.stage.show(scene ?? null);
  }

  hide(id: SceneId): void {
    if (this.current !== id) return;
    this.current = null;
    this.canvas.style.visibility = 'hidden';
    this.stage.show(null);
  }

  setProgress(id: SceneId, value: number): void {
    this.progress[id] = value;
    if (this.current === id) this.applyProgress(id);
  }

  private applyProgress(id: SceneId): void {
    const scene = this.withCat(id);
    if (scene) scene.progress = this.progress[id];
  }

  /** Runs after every drawn frame. Returns a function that stops it. */
  onFrame(watch: (id: SceneId) => void): () => void {
    this.watchers.add(watch);
    return () => this.watchers.delete(watch);
  }

  point(x: number, y: number, active: boolean): void {
    this.stage.pointerTarget.set(x, y);
    this.stage.pointer.active = active;
    if (active && this.current === 'hero') this.medina.stir(this.stage.pointerTarget);
  }

  resize(): void {
    this.stage.resize(window.innerWidth, this.canvas.clientHeight || window.innerHeight);
  }

  dispose(): void {
    this.stage.dispose();
    this.medina.dispose();
    this.piano?.dispose();
    this.street?.dispose();
    this.guitar?.dispose();
    this.library?.dispose();
  }
}
