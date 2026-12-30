import { wordmarkLetters, wordmarkSize } from '../lib/wordmark';

/** The name as four gates. Decorative: the link around it carries the label. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={`0 0 ${wordmarkSize.width} ${wordmarkSize.height}`} aria-hidden="true">
      {wordmarkLetters.map((d, i) => (
        <path key={i} d={d} fillRule="evenodd" />
      ))}
    </svg>
  );
}
