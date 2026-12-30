import { useId } from 'react';
import { starPath } from '../lib/arch';

/** A star-and-cross tile pattern drawn in fine lines, used as a quiet background. */
export function ZelligeLines({ className, size = 120 }: { className?: string; size?: number }) {
  const id = useId();
  const half = size / 2;
  return (
    <svg className={className} aria-hidden="true" width="100%" height="100%">
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          <path d={starPath(half, half, half)} fill="none" stroke="currentColor" />
          <path d={starPath(half, half, half * 0.56)} fill="none" stroke="currentColor" />
          <path d={starPath(0, 0, half * 0.2) + starPath(size, 0, half * 0.2) + starPath(0, size, half * 0.2) + starPath(size, size, half * 0.2)} fill="none" stroke="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
