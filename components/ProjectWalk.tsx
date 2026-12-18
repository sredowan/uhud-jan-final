import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Project } from '../types';
import { CUTOUTS } from '../lib/photos';
import { bedroomRange, parseDescription, sizeRange } from '../lib/site';
import { scrollToStep, useScrollProgress } from '../lib/motion';
import StatusTag from './StatusTag';

// One day passes as you walk the street: morning, noon, late afternoon, dusk.
const SKIES = [
  { sky: '#d3e8f5', dark: false },
  { sky: '#a8d4ef', dark: false },
  { sky: '#f4dcae', dark: false },
  { sky: '#17364d', dark: true },
];
const skyFor = (i: number, count: number) => SKIES[count < 2 ? 0 : Math.round((i / (count - 1)) * (SKIES.length - 1))];

const summary = (p: Project) => {
  const text = parseDescription(p.description)[0]?.paragraphs.find(t => t.length > 60);
  if (!text) return 'Details are being finalised. Leave your number and we will call you when sizes and prices are ready.';
  return text.split(/(?<=\.)\s/)[0];
};

const ProjectWalk: React.FC<{ projects: Project[] }> = ({ projects }) => {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const count = projects.length;
  useScrollProgress(ref, 'pin', p => setActive(Math.min(count - 1, Math.floor(p * count))));
  const { sky, dark } = skyFor(active, count);

  return (
    <section ref={ref} id="projects" aria-label="Our projects" className="walk" style={{ height: `${count * 100 + 30}vh` }}>
      <div className={`walk-stage ${dark ? 'on-dark text-white' : 'text-ink'}`} style={{ backgroundColor: sky }}>
        <div className={`walk-sun ${dark ? 'is-dusk' : ''}`} aria-hidden="true" />
        {projects.map((p, i) => {
          const isActive = i === active;
          const facts = [sizeRange(p), bedroomRange(p)].filter(Boolean).join(', ');
          return (
            <article key={p.id} className={`walk-slide ${isActive ? 'is-active' : i < active ? 'is-past' : ''}`} aria-hidden={!isActive}>
              <div className="walk-text">
                <StatusTag status={p.status} onDark={dark} />
                <h2 className={`display mt-2 text-[clamp(2.5rem,5.4vw,5rem)] ${dark ? '' : 'text-bottle'}`}>{p.title}</h2>
                <p className="mt-3 text-xl">{p.location}</p>
                {facts && <p className="mt-1 text-xl font-semibold">{facts}</p>}
                <p className={`mt-4 hidden max-w-lg text-lg sm:block ${dark ? 'text-white/85' : ''}`}>{summary(p)}</p>
                <Link to={`/projects/${p.id}`} tabIndex={isActive ? 0 : -1} className={`btn mt-7 ${dark ? 'btn-light' : 'btn-primary'}`}>
                  {p.units?.some(u => u.floorPlanImage) ? 'See units and floor plans' : p.units?.length ? 'See the unit sizes' : 'See this project'}
                </Link>
              </div>
              <div className="walk-building">
                {CUTOUTS[p.id]
                  ? <img src={CUTOUTS[p.id]} alt={`${p.title}, ${p.location}`} className={dark ? 'brightness-[.82]' : ''} />
                  : <img src={p.imageUrl} alt={`${p.title}, ${p.location}`} />}
              </div>
            </article>
          );
        })}
        <div className="walk-ground on-dark">
          <nav aria-label="Jump to a project" className="walk-nav">
            {projects.map((p, i) => (
              <button key={p.id} onClick={() => scrollToStep(ref.current, i, count)} aria-current={i === active} className="walk-jump">
                <span className="walk-bar"><span style={{ '--i': i, '--n': count } as React.CSSProperties} /></span>
                <span className="hidden truncate md:block">{p.title}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
};

export default ProjectWalk;
