import React, { useRef } from 'react';
import { useScrollProgress } from '../lib/motion';

/** A photo that drifts slowly inside its frame as the page scrolls. */
const ScrollPhoto: React.FC<{ src: string; alt: string; className?: string }> = ({ src, alt, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  useScrollProgress(ref, 'through');
  return (
    <div ref={ref} className={`drift ${className}`}>
      <img src={src} alt={alt} loading="lazy" />
    </div>
  );
};

export default ScrollPhoto;
