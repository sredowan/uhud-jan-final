import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { prefersReducedMotion } from '../lib/motion';

/** Eased wheel scrolling on the public pages, and on every page change a jump to the top, or to the #part the link names. */
const SmoothScroll: React.FC = () => {
  const { pathname, hash } = useLocation();
  const lenis = useRef<Lenis | null>(null);
  const enabled = !pathname.startsWith('/admin');

  useEffect(() => {
    if (!enabled || prefersReducedMotion()) return;
    const instance = new Lenis({ autoRaf: true, lerp: 0.11 });
    lenis.current = instance;
    return () => { instance.destroy(); lenis.current = null; };
  }, [enabled]);

  useEffect(() => {
    if (lenis.current) lenis.current.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
    if (!hash) return;
    // The part may appear only once the page's data has loaded, and pictures above it can still push it down,
    // so keep lining it up for a few seconds, unless the visitor scrolls first.
    let tries = 0;
    let placedAt = -1;
    const timer = window.setInterval(() => {
      if (++tries > 40 || (placedAt >= 0 && Math.abs(window.scrollY - placedAt) > 4)) return window.clearInterval(timer);
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!target) return;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 90);
      if (Math.abs(window.scrollY - top) > 4) {
        if (lenis.current) lenis.current.scrollTo(top, { immediate: true, force: true });
        else window.scrollTo(0, top);
      }
      placedAt = window.scrollY;
    }, 100);
    return () => window.clearInterval(timer);
  }, [pathname, hash]);

  return null;
};

export default SmoothScroll;
