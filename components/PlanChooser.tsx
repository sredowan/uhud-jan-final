import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Maximize2 } from 'lucide-react';
import { Project, UnitConfig } from '../types';
import { formatSize } from '../lib/site';
import { PlanDialog } from './PlanFigure';

const sqft = (u: UnitConfig) => parseFloat((u.size || '').replace(/,/g, '')) || 0;
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * Every apartment that has a floor plan, largest first. The bar under each size compares it with the largest,
 * and choosing one shows its plan beside the list.
 */
const PlanChooser: React.FC<{ projects: Project[] }> = ({ projects }) => {
  const homes = projects
    .flatMap(project => (project.units || []).filter(u => u.floorPlanImage).map(unit => ({ project, unit, size: sqft(unit) })))
    .sort((a, b) => b.size - a.size);
  const [chosen, setChosen] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  if (!homes.length) return null;

  const home = homes[Math.min(chosen, homes.length - 1)];
  const largest = homes[0].size || 1;
  const smallest = homes[homes.length - 1].size;
  const alt = `Floor plan of ${home.unit.name} at ${home.project.title}, ${formatSize(home.unit.size)}`;

  // Arrow keys move through the sizes, as in any list of choices.
  const onKey = (e: React.KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const next = (chosen + by + homes.length) % homes.length;
    setChosen(next);
    (list.current?.children[next] as HTMLElement | undefined)?.focus();
  };

  return (
    <section aria-labelledby="plans-heading" className="bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-start gap-8 px-4 py-20 sm:px-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-14 lg:py-28">
        <div>
          <h2 id="plans-heading" className="display text-[clamp(2.2rem,3.6vw,2.9rem)] text-bottle">Find the home that fits your family</h2>
          <p className="mt-4 text-lg text-muted">
            {smallest && smallest !== largest
              ? `Our apartments run from ${formatSize(String(smallest))} to ${formatSize(String(largest))}. Choose a size to see its layout.`
              : 'Choose an apartment to see its layout.'}
          </p>

          <div
            ref={list}
            role="radiogroup"
            aria-label="Apartment sizes"
            onKeyDown={onKey}
            className="-mx-4 mt-8 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:border-t lg:border-ink/15 lg:p-0"
          >
            {homes.map((h, i) => (
              <button
                key={h.project.id + h.unit.name}
                type="button"
                role="radio"
                aria-checked={i === chosen}
                tabIndex={i === chosen ? 0 : -1}
                onClick={() => setChosen(i)}
                className={`w-60 shrink-0 snap-start border px-4 py-3.5 text-left transition-colors lg:w-auto lg:border-0 lg:border-b lg:px-5 lg:py-3 ${i === chosen ? 'border-bottle bg-bottle text-white lg:border-b-bottle' : 'border-ink/15 hover:bg-sky-light'}`}
              >
                <span className="block text-2xl font-semibold leading-tight lg:text-xl">{formatSize(h.unit.size)}</span>
                <span className={`mt-1 block leading-snug ${i === chosen ? 'text-white/85' : 'text-muted'}`}>
                  {h.unit.name}, {h.project.title.replace(/^Uhud\s+/, '')}. {count(Number(h.unit.bedrooms), 'bedroom')}
                </span>
                <span className="size-bar" aria-hidden="true"><span style={{ '--w': h.size / largest } as React.CSSProperties} /></span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:sticky lg:top-24">
          <button type="button" onClick={() => viewer.current?.showModal()} className="flex aspect-[4/3] w-full cursor-zoom-in items-center justify-center border border-ink/15 bg-plan p-2 sm:p-4 lg:aspect-auto lg:h-[min(40rem,calc(100svh-14rem))]" aria-label={`${alt}. Open full size`}>
            <img key={home.unit.floorPlanImage} src={home.unit.floorPlanImage} alt="" decoding="async" className="plan-in max-h-full max-w-full object-contain" />
          </button>

          <div className="mt-5 flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
            <div>
              <h3 className="text-2xl font-semibold text-ink">{home.unit.name} at {home.project.title}</h3>
              <p className="mt-1 text-lg text-muted">
                {home.project.location}. {[count(Number(home.unit.bedrooms), 'bedroom'), count(Number(home.unit.bathrooms), 'bathroom'), count(Number(home.unit.balconies), 'balcony', 'balconies')].join(', ')}.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => viewer.current?.showModal()} className="btn btn-outline text-bottle"><Maximize2 className="h-5 w-5" aria-hidden="true" /> View full size</button>
              <Link to={`/projects/${home.project.id}${home.project.buildingPlans?.length ? '#floors' : ''}`} className="btn btn-primary">
                {home.project.buildingPlans?.length ? 'See the whole floor' : `See ${home.project.title}`}
              </Link>
            </div>
          </div>
        </div>

        <PlanDialog ref={viewer} src={home.unit.floorPlanImage || ''} alt={alt} />
      </div>
    </section>
  );
};

export default PlanChooser;
