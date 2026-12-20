import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpDown, Car, Check, MapPin, Maximize2, Phone, PhoneCall, ShieldCheck, X, Zap } from 'lucide-react';
import { useProjects } from '../context/ProjectContext';
import ProjectCard from '../components/ProjectCard';
import { usePageMeta } from '../lib/meta';
import StatusTag from '../components/StatusTag';
import { PhotoTimeline } from '../components/Photos';
import { byMonth } from '../lib/gallery';
import WhatsAppIcon from '../components/WhatsAppIcon';
import { bedroomRange, formatSize, mapsLink, parseDescription, sizeRange, sortUnits, telLink, whatsappLink } from '../lib/site';

const amenityIcon = (name: string) => {
  const n = name.toLowerCase();
  if (/lift|elevator/.test(n)) return ArrowUpDown;
  if (/generator|power/.test(n)) return Zap;
  if (/car|parking/.test(n)) return Car;
  if (/pbx|intercom|communication/.test(n)) return PhoneCall;
  if (/security|cctv|guard/.test(n)) return ShieldCheck;
  return Check;
};

const ProjectDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getProject, projects, gallery, settings, loading, error } = useProjects();
  const [activeUnit, setActiveUnit] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);

  useEffect(() => setActiveUnit(0), [id]);

  const project = getProject(id || '');
  const metaFacts = project ? [sizeRange(project), bedroomRange(project)].filter(Boolean).join(', ') : '';
  usePageMeta(
    project ? `${project.title}, ${project.location} | Uhud Builders` : 'Apartments in Dhaka | Uhud Builders',
    project ? `${project.title} by Uhud Builders, ${project.location}. ${metaFacts ? `${metaFacts}. ` : ''}See floor plans and facilities, and book a site visit.` : 'Apartment projects by Uhud Builders in Dhaka.',
    { image: project?.imageUrl }
  );
  if (!project) {
    if (loading || error) {
      return (
        <p role="status" className="mx-auto min-h-[70vh] max-w-7xl px-4 py-20 text-lg text-muted sm:px-6 lg:px-8">
          {loading ? 'Loading project' : 'This project could not be loaded. Check your connection and refresh the page.'}
        </p>
      );
    }
    return <Navigate to="/projects" replace />;
  }

  const units = sortUnits(project.units);
  const unit = units[activeUnit] || units[0];
  const description = parseDescription(project.description);
  const comingSoon = /^coming soon\.?$/i.test((project.description || '').trim());
  const others = projects.filter(p => p.id !== project.id).slice(0, 3);
  const whatsapp = whatsappLink(settings, `Assalamu alaikum, I would like to know more about ${project.title}${unit ? ` (${unit.name})` : ''}.`);
  const visitLink = `/contact?project=${encodeURIComponent(project.title)}`;
  const months = byMonth(gallery.filter(g => g.projectId === project.id));
  const price = project.price && !/contact/i.test(project.price) ? project.price : 'On request';

  const facts = [
    { label: 'Sizes', value: sizeRange(project) },
    { label: 'Bedrooms', value: bedroomRange(project).replace(' bedrooms', '') },
    { label: 'Unit types', value: units.length ? String(units.length) : '' },
    { label: 'Price', value: price },
  ].filter(f => f.value);

  return (
    <div>
      <section className="bg-sky">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-8 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:px-8">
          <div className="flex flex-col lg:pb-14">
            <Link to="/projects" className="inline-flex items-center gap-2 self-start font-medium text-bottle underline-offset-4 hover:underline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All projects
            </Link>

            <div className="mt-10 lg:mt-auto">
              <StatusTag status={project.status} />
              <h1 className="display mt-2 text-[clamp(2.75rem,5.5vw,4.75rem)] text-bottle">{project.title}</h1>
              <a href={mapsLink(`${project.location}, Dhaka`)} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-start gap-2 text-lg text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                {project.location}
              </a>

              <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-5 border-t border-bottle/25 pt-6">
                {facts.map(f => (
                  <div key={f.label}>
                    <dt className="text-base text-muted">{f.label}</dt>
                    <dd className="text-xl font-semibold text-ink">{f.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link to={visitLink} className="rounded-full bg-primary px-7 py-3 font-semibold text-white transition-colors hover:bg-bottle">Book a site visit</Link>
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border-2 border-bottle px-6 py-2.5 font-semibold text-bottle transition-colors hover:bg-bottle hover:text-white">
                    <WhatsAppIcon className="h-5 w-5" /> Ask on WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>

          <img src={project.imageUrl} alt={`${project.title} building design`} className="aspect-[4/5] max-h-[44rem] w-full object-cover" />
        </div>
      </section>

      {unit && (
        <section aria-labelledby="units-heading" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <h2 id="units-heading" className="display text-4xl text-bottle sm:text-5xl">Units and floor plans</h2>

          {units.length > 1 && (
            <div role="group" aria-label="Choose a unit" className="mt-8 flex flex-wrap gap-2">
              {units.map((u, i) => (
                <button
                  key={u.name + i}
                  onClick={() => setActiveUnit(i)}
                  aria-pressed={u === unit}
                  className={`border-2 px-5 py-2.5 text-left transition-colors ${u === unit ? 'border-bottle bg-bottle text-white' : 'border-ink/20 hover:border-bottle'}`}
                >
                  <span className="block text-lg font-semibold leading-tight">{u.name}</span>
                  <span className={u === unit ? 'text-white/80' : 'text-muted'}>{formatSize(u.size)}</span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1.9fr_1fr] lg:gap-14">
            {unit.floorPlanImage ? (
              <button onClick={() => viewer.current?.showModal()} className="group block w-full cursor-zoom-in border border-ink/15 bg-white">
                <img src={unit.floorPlanImage} alt={`Floor plan of ${unit.name}`} className="w-full" />
                <span className="flex items-center justify-center gap-2 border-t border-ink/15 bg-white px-3 py-2.5 font-medium text-bottle group-hover:underline">
                  <Maximize2 className="h-4 w-4" aria-hidden="true" /> View larger
                </span>
              </button>
            ) : (
              <div className="flex min-h-[18rem] flex-col items-start justify-center bg-sky-light p-8 sm:p-12">
                <p className="text-2xl font-semibold text-ink">The {unit.name} plan is not online yet</p>
                <p className="mt-2 max-w-md text-lg text-muted">Message us and we will send it to you.</p>
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-white transition-colors hover:bg-bottle">
                    <WhatsAppIcon className="h-5 w-5" /> Request the plan
                  </a>
                )}
              </div>
            )}

            <div>
              <h3 className="text-2xl font-semibold text-ink">{unit.name}</h3>
              <dl className="mt-3 divide-y divide-ink/15 border-y border-ink/15 text-lg">
                {[['Size', formatSize(unit.size)], ['Bedrooms', unit.bedrooms], ['Bathrooms', unit.bathrooms], ['Balconies', unit.balconies]].map(([label, value]) => (
                  <div key={label} className="flex justify-between py-3">
                    <dt className="text-muted">{label}</dt>
                    <dd className="font-semibold text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
              {unit.features?.length > 0 && (
                <ul className="mt-5 space-y-2">
                  {unit.features.map(f => <li key={f} className="flex gap-2"><Check className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />{f}</li>)}
                </ul>
              )}
              <p className="mt-5 text-muted">Want a different layout? Ask us early and we can look at changes to the interior.</p>
            </div>
          </div>

          <dialog data-lenis-prevent ref={viewer} className="plan-viewer" aria-label={`Floor plan of ${unit.name}`} onClick={e => e.target === viewer.current && viewer.current?.close()}>
            <button onClick={() => viewer.current?.close()} className="fixed right-4 top-4 z-10 inline-flex items-center gap-2 rounded-full bg-bottle px-5 py-2.5 font-semibold text-white">
              <X className="h-5 w-5" aria-hidden="true" /> Close
            </button>
            {unit.floorPlanImage && <img src={unit.floorPlanImage} alt={`Floor plan of ${unit.name}`} className="mx-auto h-full min-w-[56rem] max-w-none object-contain lg:min-w-0 lg:w-full" />}
          </dialog>
        </section>
      )}

      <section className="bg-sky-light">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.9fr_1fr] lg:gap-14 lg:px-8">
          <div>
            <h2 className="display text-4xl text-bottle sm:text-5xl">About {project.title}</h2>
            {comingSoon ? (
              <p className="mt-6 max-w-2xl text-lg text-muted">We are still finalising the details of this project. Leave your number and we will call you when unit sizes and prices are ready.</p>
            ) : description.map((s, i) => (
              <div key={i} className="mt-8 max-w-3xl first-of-type:mt-6">
                {s.heading && <h3 className="text-2xl font-semibold text-ink">{s.heading}</h3>}
                {s.paragraphs.map((p, j) => <p key={j} className="mt-3 text-lg text-muted">{p}</p>)}
                {s.items.length > 0 && (
                  <dl className="mt-4 divide-y divide-bottle/15 border-y border-bottle/15 text-lg">
                    {s.items.map((item, j) => (
                      <div key={j} className="grid gap-x-6 py-3 sm:grid-cols-[11rem_1fr]">
                        {item.label && <dt className="font-semibold text-ink">{item.label}</dt>}
                        <dd className={`text-muted ${item.label ? '' : 'sm:col-span-2'}`}>{item.text}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            ))}
          </div>

          <aside className="space-y-10">
            {project.buildingAmenities.length > 0 && (
              <div>
                <h2 className="text-2xl font-semibold text-ink">In the building</h2>
                <ul className="mt-4 space-y-3 text-lg">
                  {project.buildingAmenities.map(a => {
                    const Icon = amenityIcon(a);
                    return <li key={a} className="flex items-start gap-3"><Icon className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />{a}</li>;
                  })}
                </ul>
              </div>
            )}
            <div className="on-dark bg-bottle p-7 text-white lg:sticky lg:top-28">
              <h2 className="text-2xl font-semibold leading-tight">Ask about {project.title}</h2>
              <p className="mt-2 text-white/80">Prices, available floors, or a time to visit.</p>
              <a href={telLink(settings.contact.phone)} className="mt-5 flex items-center gap-3 text-2xl font-semibold underline-offset-4 hover:underline">
                <Phone className="h-5 w-5" aria-hidden="true" /> {settings.contact.phone}
              </a>
              <Link to={visitLink} className="mt-6 block rounded-full bg-white px-6 py-3 text-center font-semibold text-bottle transition-colors hover:bg-sky">Book a site visit</Link>
            </div>
          </aside>
        </div>
      </section>

      {months.length > 0 && (
        <section aria-labelledby="progress-heading" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
          <h2 id="progress-heading" className="display text-4xl text-bottle sm:text-5xl">{project.status === 'Completed' ? 'How it was built' : 'Progress, month by month'}</h2>
          <div className="mt-10"><PhotoTimeline months={months.slice(0, 3)} /></div>
          {months.length > 3 && <Link to={`/gallery?show=project:${project.id}`} className="btn btn-outline mt-10 text-bottle">See all {months.length} months</Link>}
        </section>
      )}

      {others.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <h2 className="display text-4xl text-bottle sm:text-5xl">Other projects</h2>
          <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {others.map(p => <ProjectCard key={p.id} project={p} />)}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProjectDetails;
