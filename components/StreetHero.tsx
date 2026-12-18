import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Project } from '../types';
import { CUTOUTS } from '../lib/photos';
import { useScrollProgress } from '../lib/motion';

interface Props { title: string; subtitle: string; projects: Project[]; image?: string }

const StreetHero: React.FC<Props> = ({ title, subtitle, projects, image }) => {
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref, 'pin');
  const street = projects.filter(p => CUTOUTS[p.id]).slice(0, 4);

  return (
    <section ref={ref} className={`hero ${image ? 'on-dark hero-photo' : ''}`}>
      <div className="hero-stage">
        {image && <img src={image} alt="" className="hero-backdrop" />}
        <div className="hero-copy">
          <h1 className="display sm:whitespace-pre-line text-[clamp(2.35rem,min(6.2vw,9.5vh),5.6rem)]">{title}</h1>
          <p className="mx-auto mt-4 max-w-3xl text-balance text-[clamp(1.1rem,1.5vw,1.3rem)] leading-relaxed">{subtitle}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="#projects" className="btn btn-primary">Walk down our street</a>
            <Link to="/contact" className="btn btn-outline">Book a site visit</Link>
          </div>
        </div>
        {!image && (
          <div className="hero-street" aria-hidden="true">
            {street.map((p, i) => (
              <div key={p.id} className="hero-building" style={{ '--i': i } as React.CSSProperties}>
                <img src={CUTOUTS[p.id]} alt="" />
              </div>
            ))}
          </div>
        )}
        {!image && <div className="hero-ground" aria-hidden="true" />}
      </div>
    </section>
  );
};

export default StreetHero;
