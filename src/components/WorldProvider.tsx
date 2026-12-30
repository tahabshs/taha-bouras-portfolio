import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { bindWorld } from '../lib/bind-world';
import { isImmersive, ScrollTrigger } from '../lib/scroll';
import type { World } from '../world/world';

const WorldContext = createContext<World | null>(null);

/** The 3D world, or null while it loads and on devices that cannot run it. */
export const useWorld = () => useContext(WorldContext);

function fallBackToSimplePage(reason: unknown): void {
  console.warn('The 3D world could not start, showing the simple page instead.', reason);
  document.documentElement.classList.remove('immersive', 'is-intro', 'asleep', 'is-locked');
  ScrollTrigger.refresh();
}

export function WorldProvider({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState<World | null>(null);

  useEffect(() => {
    if (!isImmersive()) return;
    let cancelled = false;
    let created: World | undefined;
    let unbind: (() => void) | undefined;
    (async () => {
      try {
        const module = await import('../world/world');
        if (cancelled || !canvas.current) return;
        created = new module.World(canvas.current);
        created.medina.intro = document.documentElement.classList.contains('is-intro') ? 0 : 1;
        await created.ready();
        if (cancelled) return;
        unbind = bindWorld(created);
        if (import.meta.env.DEV) Object.assign(window, { world: created });
        document.documentElement.classList.add('is-ready');
        setWorld(created);
      } catch (error) {
        if (!cancelled) fallBackToSimplePage(error);
      }
    })();
    return () => {
      cancelled = true;
      unbind?.();
      created?.dispose();
    };
  }, []);

  return (
    <WorldContext value={world}>
      <canvas ref={canvas} className="stage" aria-hidden="true" />
      {children}
    </WorldContext>
  );
}
