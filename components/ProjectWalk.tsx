import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Project } from '../types';
import { CUTOUTS } from '../lib/photos';
import { bedroomRange, parseDescription, sizeRange } from '../lib/site';
import { prefersReducedMotion, scrollToStep, useScrollProgress } from '../lib/motion';
import StatusTag from './StatusTag';

// One day passes as you walk the street. Each sky is the same view in a different light.
const SKIES = [
  { name: 'dawn', dark: false },
  { name: 'noon', dark: false },
  { name: 'afternoon', dark: false },
  { name: 'night', dark: true },
];
const LAST = SKIES.length - 1;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** The hour for the sun and moon: 0 dawn, 1 noon, 2 afternoon, 3 night. It starts just before sunrise and never pauses. */
const hourAt = (progress: number, count: number) =>
  count < 2 ? 0 : ((progress * count - 0.5) / (count - 1)) * LAST;

/** The sky's colour settles while a project is showing, then changes on the way to the next one. */
const skyAt = (hour: number) => {
  const t = Math.min(LAST, Math.max(0, hour));
  const step = Math.floor(t);
  const x = clamp((t - step - 0.2) / 0.6);
  return step + x * x * (3 - 2 * x);
};

/** Moves everything in the sky. Positions are shares of the picture, so they line up at every screen size. */
const paintSky = (scene: HTMLElement, hour: number) => {
  const find = (name: string) => scene.querySelector<HTMLElement>(`.${name}`);
  const show = (name: string, opacity: number) => { const el = find(name); if (el) el.style.opacity = clamp(opacity).toFixed(3); };
  const place = (name: string, x: number, y: number) => {
    const el = find(name);
    if (el) el.style.transform = `translate3d(${(x * 100).toFixed(2)}%, ${(y * 100).toFixed(2)}%, 0)`;
  };
  const sky = skyAt(hour);
  const night = clamp(sky - 2) ** 1.5; // Night arrives a little later, so dark text stays readable until it turns white.
  show('sky-noon', sky);
  show('sky-afternoon', sky - 1);
  show('sky-night', night);
  // The sun climbs from behind the rooftops, peaks around noon and sets before the moon comes up.
  place('sun-path', 0.53 + 0.015 * hour, 0.42 + 0.306 * (hour - 1.1) ** 2);
  show('sun-dawn', 1 - hour / 0.8);
  show('sun-noon', Math.min(hour / 0.7, 2 - hour / 1.0));
  show('sun-gold', (hour - 1.1) / 0.7);
  place('moon-path', 0.46 + 0.015 * (hour - 2), 0.435 + 0.65 * Math.max(0, 3.3 - hour) ** 2);
  show('stars', (hour - 2.45) / 0.4);
  show('clouds', sky < 1 ? 0.45 + 0.5 * sky : sky < 2 ? 0.95 - 0.5 * (sky - 1) : 0.45 - 0.33 * (sky - 2));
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
  const scene = useRef<HTMLDivElement>(null);
  useScrollProgress(ref, 'pin', p => {
    const step = Math.min(count - 1, Math.floor(p * count));
    setActive(step);
    // With reduced motion the sky changes once per project instead of moving.
    const progress = prefersReducedMotion() ? (step + 0.5) / count : p;
    if (scene.current) paintSky(scene.current, hourAt(progress, count));
  });
  const { name, dark } = SKIES[count < 2 ? 0 : Math.round((active / (count - 1)) * LAST)];

  return (
    <section ref={ref} id="projects" aria-label="Our projects" className="walk" style={{ height: `${count * 100 + 30}vh` }}>
      <div className={`walk-stage is-${name} ${dark ? 'on-dark text-white' : 'text-ink'}`}>
        <div className="walk-skies" aria-hidden="true">
          <div ref={scene} className="scene">
            {SKIES.map(({ name }) => <img key={name} className={`sky sky-${name}`} src={`/images/sky/${name}.webp`} alt="" />)}
            <div className="stars"><span /><span /></div>
            <div className="lights">
              <div className="sun-path"><div className="sun"><i className="sun-dawn" /><i className="sun-noon" /><i className="sun-gold" /></div></div>
              <div className="moon-path"><div className="moon"><img src="/images/sky/moon.webp" alt="" /></div></div>
            </div>
            <div className="clouds"><span /></div>
          </div>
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
