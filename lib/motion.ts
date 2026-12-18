import { RefObject, useEffect, useRef } from 'react';

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Tracks how far an element has scrolled and writes it to the element as the CSS variable --p (0 to 1).
 * "pin": progress through a tall section whose inner stage is sticky.
 * "through": progress from entering at the bottom of the screen to leaving at the top.
 */
export const useScrollProgress = (
  ref: RefObject<HTMLElement>,
  mode: 'pin' | 'through',
  onChange?: (progress: number) => void
) => {
  const callback = useRef(onChange);
  callback.current = onChange;

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = mode === 'pin' ? -top / Math.max(1, height - vh) : (vh - top) / (vh + height);
      const p = Math.min(1, Math.max(0, raw));
      el.style.setProperty('--p', p.toFixed(4));
      callback.current?.(p);
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    };
  }, [ref, mode]);
};

/** Scroll to the part of a pinned section where step `index` of `count` is showing. */
export const scrollToStep = (section: HTMLElement | null, index: number, count: number) => {
  if (!section) return;
  const top = section.getBoundingClientRect().top + window.scrollY;
  const distance = section.offsetHeight - window.innerHeight;
  window.scrollTo({ top: top + distance * ((index + 0.5) / count), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
};
