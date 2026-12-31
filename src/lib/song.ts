import { useEffect, useRef, useState, type RefObject } from 'react';
import { playVideo, type Player } from './youtube';

export type SongState = 'idle' | 'loading' | 'playing' | 'paused' | 'failed';

/**
 * A song on YouTube that starts on request. It waits while its section is out of sight
 * and goes on when the visitor comes back.
 */
export function useSong(videoId: string): { state: SongState; toggle: () => void; box: RefObject<HTMLDivElement | null> } {
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const [state, setState] = useState<SongState>('idle');
  const playing = useRef(false);

  const onPlaying = (now: boolean) => {
    playing.current = now;
    setState(now ? 'playing' : 'paused');
  };

  useEffect(() => {
    const section = box.current?.closest('.hour');
    const next = section?.nextElementSibling;
    if (!section || !next) return;
    // The next section slides over this one, so being on screen is not enough.
    let here = false;
    let covered = false;
    let waiting = false;
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (target === section) here = isIntersecting;
        else covered = isIntersecting;
      }
      const inSight = here && !covered;
      if (!inSight && playing.current) {
        waiting = true;
        player.current?.pauseVideo();
      } else if (inSight && waiting) {
        waiting = false;
        player.current?.playVideo();
      }
    }, { rootMargin: '0px 0px -55% 0px' });
    observer.observe(section);
    observer.observe(next);
    return () => {
      observer.disconnect();
      player.current?.destroy();
      player.current = null;
    };
  }, []);

  const toggle = () => {
    if (state === 'playing') return player.current?.pauseVideo();
    if (state === 'paused') return player.current?.playVideo();
    if (state === 'loading' || !box.current) return;
    setState('loading');
    const onError = () => setState('failed');
    // Some phones only start a video after a second tap, so the button must not stay busy.
    const onReady = () => window.setTimeout(() => setState((now) => (now === 'loading' ? 'paused' : now)), 2500);
    playVideo(box.current, videoId, { onReady, onPlaying, onError }).then((ready) => {
      player.current = ready;
    }, onError);
  };

  return { state, toggle, box };
}
