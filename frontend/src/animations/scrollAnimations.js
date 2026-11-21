import { useEffect, useState } from 'react';

// Viewport options shared by every scroll reveal (fire once, a little before fully visible).
export const viewport = { once: true, margin: '0px 0px -80px 0px' };

/** Scroll progress 0..1 for the page progress bar; uses rAF to stay off the main thread budget. */
export function useScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const calc = () => {
      raf = 0;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setP(h > 0 ? Math.min(1, window.scrollY / h) : 0);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(calc); };
    window.addEventListener('scroll', onScroll, { passive: true });
    calc();
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);
  return p;
}
