import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useScrollProgress } from '../lib/motion';

interface Props { title: string; subtitle: string; image?: string }

// The rickshaw's light trail, traced from the picture (1664 by 936).
const RIBBON = 'M204 836C250 850 300 856 350 856C440 856 530 834 640 832C740 831 800 848 890 848C980 848 1030 830 1116 830C1210 830 1280 846 1380 846C1470 846 1540 836 1630 833';

/**
 * Dhaka at night with the four projects. Both pictures share one frame, so the buildings stay still
 * while the street and its rickshaw turn into the river and a boat. Scrolling brings the dawn.
 */
const NightHero: React.FC<Props> = ({ title, subtitle, image }) => {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref, 'pin');

  return (
    <section ref={ref} className={`hero on-dark ${image ? 'hero-photo' : ''}`}>
      <div className="hero-stage">
        {image ? <img src={image} alt="" className="hero-backdrop" /> : (
          <div className="hero-night">
            <div className="hero-sides" aria-hidden="true"><i /><i className="hero-river" /></div>
            <div className="hero-scene">
              <img src="/images/hero/ribbon.webp" width="1664" height="936" {...{ fetchpriority: 'high' }}
                alt="Uhud Hafeez Palace, Uhud Mayer Badhon, Uhud Sarkar Garden and Uhud Tower lit up at night in Dhaka, joined by the light trail of a rickshaw" />
              <svg viewBox="0 0 1664 936" aria-hidden="true"><path d={RIBBON} pathLength="100" /><path d={RIBBON} pathLength="100" /></svg>
              <img src="/images/hero/lanterns.webp" width="1664" height="936" alt="" className="hero-river" />
            </div>
            <div className="hero-dawn" aria-hidden="true" />
          </div>
        )}
        <div className="hero-copy">
          <h1 className="display sm:whitespace-pre-line">{title}</h1>
          <p className="mx-auto mt-3 max-w-3xl text-balance text-[clamp(1.05rem,1.4vw,1.25rem)] leading-relaxed text-white/90">{subtitle}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a href="#projects" className="btn btn-light">Walk down our street</a>
            <Link to="/contact" className="btn btn-outline">Book a site visit</Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default NightHero;
