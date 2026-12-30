import type { SceneId, World } from '../world/world';
import { petCat } from './cats';
import { floatHearts } from './hearts';
import { ScrollTrigger } from './scroll';

/** Connects the 3D world to the page: scroll position, pointer, window size. */
export function bindWorld(world: World): () => void {
  let active: SceneId | null = null;
  const triggers: ScrollTrigger[] = [];

  document.querySelectorAll<HTMLElement>('[data-scene]').forEach((zone) => {
    const id = zone.dataset.scene as SceneId;
    const walk = zone.querySelector<HTMLElement>('[data-walk]') ?? zone;
    const follow = (self: ScrollTrigger) => world.setProgress(id, self.progress);
    triggers.push(ScrollTrigger.create({ trigger: walk, start: 'top top', end: 'bottom bottom', onUpdate: follow, onRefresh: follow }));
    const toggle = (self: ScrollTrigger) => {
      if (self.isActive) {
        active = id;
        world.show(id);
      } else {
        if (active === id) active = null;
        world.hide(id);
      }
    };
    triggers.push(ScrollTrigger.create({ trigger: zone, start: 'top bottom', end: 'bottom top', onToggle: toggle, onRefresh: toggle }));
  });

  const isControl = (target: EventTarget | null) => target instanceof Element && target.closest('a, button, input, textarea, dialog') !== null;
  const place = (event: PointerEvent | MouseEvent) =>
    [(event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2] as const;
  const catScene = () => (active ? world.withCat(active) : undefined);
  const root = document.documentElement;

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const [x, y] = place(event);
    world.point(x, y, true);
    const onCat = !isControl(event.target) && (catScene()?.touchesCat(world.stage.pointerTarget) ?? false);
    root.classList.toggle('on-cat', onCat);
  };
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') return;
    const [x, y] = place(event);
    world.point(x, y, true);
  };
  const onLeave = () => world.point(0, 0, false);
  const onClick = (event: MouseEvent) => {
    if (!active || isControl(event.target)) return;
    const [x, y] = place(event);
    world.stage.pointerTarget.set(x, y);
    const scene = catScene();
    if (!scene?.touchesCat(world.stage.pointerTarget)) return;
    scene.petCat();
    petCat();
    floatHearts(event.clientX, event.clientY - 20);
  };

  let width = window.innerWidth;
  const onResize = () => {
    // Phones fire resize whenever the address bar slides; only a new width matters there.
    if (matchMedia('(pointer: coarse)').matches && window.innerWidth === width) return;
    width = window.innerWidth;
    world.resize();
  };
  const onVisibility = () => (document.hidden ? world.stage.stop() : world.stage.start());

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('click', onClick);
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    triggers.forEach((trigger) => trigger.kill());
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('click', onClick);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
