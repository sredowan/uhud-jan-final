import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { prefersReducedMotion } from '../lib/motion';

/** Eased wheel scrolling on the public pages, and a jump to the top on every page change. */
const SmoothScroll: React.FC = () => {
  const { pathname } = useLocation();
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
  }, [pathname]);

  return null;
};

export default SmoothScroll;
