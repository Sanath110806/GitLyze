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
    const ticksPerChar = 5;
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
    }, 38);
  }, [text]);

  useEffect(() => {
    const startTimeout = setTimeout(runScramble, 180);
    const loopInterval = setInterval(runScramble, 4800);
    return () => {
      clearTimeout(startTimeout);
      clearInterval(loopInterval);
      clearInterval(timerRef.current);
    };
  }, [runScramble]);

  return (
    <span
      onMouseEnter={runScramble}
      className={`shiny-token inline-flex items-center justify-center rounded-xl border border-white/[0.2] bg-white/[0.07] px-3 py-0.5 font-mono font-bold tracking-normal backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.24)] cursor-default select-none align-baseline ${className}`}
    >
      {chars.map((ch, idx) => (
        <span
          key={idx}
          className={`inline-block w-[1.05ch] text-center transition-colors duration-150 ${
            idx < lockedCount ? 'text-white' : 'text-zinc-400'
          }`}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}
