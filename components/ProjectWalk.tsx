import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Project } from '../types';
import { CUTOUTS } from '../lib/photos';
import { bedroomRange, parseDescription, sizeRange } from '../lib/site';
import { scrollToStep, useScrollProgress } from '../lib/motion';
import StatusTag from './StatusTag';

// One day passes as you walk the street. Each sky is the same view in a different light.
const SKIES = [
  { name: 'dawn', dark: false },
  { name: 'noon', dark: false },
  { name: 'afternoon', dark: false },
  { name: 'night', dark: true },
];
const LAST = SKIES.length - 1;

/** Where in the day (0 to 3) a scroll position falls. It rests on each project and changes between them. */
const timeOfDay = (progress: number, count: number) => {
  if (count < 2) return 0;
  const t = Math.min(count - 1, Math.max(0, progress * count - 0.5));
  const step = Math.floor(t);
  const x = Math.min(1, Math.max(0, (t - step - 0.2) / 0.6));
  return ((step + x * x * (3 - 2 * x)) / (count - 1)) * LAST;
};

const summary = (p: Project) => {
  const text = parseDescription(p.description)[0]?.paragraphs.find(t => t.length > 60);
  if (!text) return 'Details are being finalised. Leave your number and we will call you when sizes and prices are ready.';
  return text.split(/(?<=\.)\s/)[0];
};

const ProjectWalk: React.FC<{ projects: Project[] }> = ({ projects }) => {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const count = projects.length;
  const skies = useRef<HTMLDivElement>(null);
  useScrollProgress(ref, 'pin', p => {
    setActive(Math.min(count - 1, Math.floor(p * count)));
    const time = timeOfDay(p, count);
    // The first sky is always there; each later one fades in on top of it.
    Array.from(skies.current?.children ?? []).forEach((sky, i) => {
      const shown = Math.min(1, Math.max(0, time - i + 1));
      // Night arrives a little later, so the dark text stays readable until it turns white.
      if (i > 0) (sky as HTMLElement).style.opacity = String(SKIES[i].dark ? shown ** 1.5 : shown);
    });
  });
  const { name, dark } = SKIES[count < 2 ? 0 : Math.round((active / (count - 1)) * LAST)];

  return (
    <section ref={ref} id="projects" aria-label="Our projects" className="walk" style={{ height: `${count * 100 + 30}vh` }}>
      <div className={`walk-stage is-${name} ${dark ? 'on-dark text-white' : 'text-ink'}`}>
        <div ref={skies} className="walk-skies" aria-hidden="true">
          {SKIES.map(({ name }) => <img key={name} src={`/images/sky/${name}.webp`} alt="" />)}
        </div>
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
                  ? <img src={CUTOUTS[p.id]} alt={`${p.title}, ${p.location}`} />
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
