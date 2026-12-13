import { useCallback, useEffect, useRef, useState } from 'react';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>*#_';

export function DecryptedWord({ text = 'ANY', className = '' }) {
  const [chars, setChars] = useState(() => text.split(''));
  const [lockedCount, setLockedCount] = useState(text.length);
  const timerRef = useRef(null);

  const runScramble = useCallback(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setChars(text.split(''));
      setLockedCount(text.length);
      return;
    }

    clearInterval(timerRef.current);
    let step = 0;
    const ticksPerChar = 6;
    const totalSteps = text.length * ticksPerChar;

    setLockedCount(0);

    timerRef.current = setInterval(() => {
      step += 1;
      const locked = Math.floor(step / ticksPerChar);
      setLockedCount(locked);

      setChars(
        text.split('').map((target, idx) => {
          if (idx < locked || target === ' ') return target;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
      );

      if (step >= totalSteps) {
        clearInterval(timerRef.current);
        setChars(text.split(''));
        setLockedCount(text.length);
      }
    }, 42);
  }, [text]);

  useEffect(() => {
    const startTimeout = setTimeout(runScramble, 150);
    const loopInterval = setInterval(runScramble, 2600);
    return () => {
      clearTimeout(startTimeout);
      clearInterval(loopInterval);
      clearInterval(timerRef.current);
    };
  }, [runScramble]);

  return (
    <span
      onMouseEnter={runScramble}
      className={`inline-flex items-baseline font-mono font-bold tracking-normal cursor-default select-none ${className}`}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {chars.map((ch, idx) => (
          <span
            key={idx}
            className={`inline-block w-[1.02ch] text-center transition-colors duration-150 ${
              idx < lockedCount ? 'shiny-word-char' : 'text-zinc-500'
            }`}
          >
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}
