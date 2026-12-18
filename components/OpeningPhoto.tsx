import React, { useRef } from 'react';
import { useScrollProgress } from '../lib/motion';

/** A photo that opens from a framed window to the full width of the screen as you scroll. */
const OpeningPhoto: React.FC<{ src: string; alt: string; title: string; text: string }> = ({ src, alt, title, text }) => {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref, 'pin');
  return (
    <section ref={ref} className="opening">
      <div className="opening-stage">
        <img src={src} alt={alt} loading="lazy" />
        <div className="opening-text on-dark">
          <h2 className="display text-[clamp(2.4rem,5.4vw,5rem)]">{title}</h2>
          <p className="mt-3 max-w-xl text-xl text-white/90">{text}</p>
        </div>
        <p className="photo-note">Illustration. Finishes vary by project.</p>
      </div>
    </section>
  );
};

export default OpeningPhoto;
