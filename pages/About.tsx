import React from 'react';
import { Link } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import ScrollPhoto from '../components/ScrollPhoto';
import StatusTag from '../components/StatusTag';
import { mapsLink, telLink } from '../lib/site';
import { PROMISES } from './Home';
import { usePageMeta } from '../lib/meta';

const STEPS = [
  { title: 'Compare the units', text: 'Look through sizes and floor plans here, or ask us to send them to you. Tell us your budget and how many rooms you need.' },
  { title: 'Visit the site', text: 'See the street, the plot and the progress for yourself. We will meet you there.' },
  { title: 'Settle your layout', text: 'If you want a wall moved or a room used differently, this is the time to decide it with us.' },
  { title: 'Follow the build', text: 'Call, message or drop in at the office to ask how your building is coming along, right up to handover.' },
];

const About: React.FC = () => {
  const { settings, projects } = useProjects();
  const { content, contact } = settings;
  const photos = projects.filter(p => p.imageUrl);
  const lead = photos.find(p => /badon|badhon/i.test(p.title)) || photos[0];

  usePageMeta('About Uhud Builders | Apartment developer in Dhanmondi, Dhaka', 'Uhud Builders Ltd builds family apartments in Mohammadpur, Hazaribagh and Dhanmondi. Read how we choose our locations, what we promise and how buying works.');

  return (
    <div>
      <section className="bg-sky">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-14 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:gap-16 lg:px-8">
          <div className="lg:self-center lg:pb-14">
            <h1 className="display text-[clamp(2.5rem,5vw,4.25rem)] text-bottle">A home is a trust placed in us</h1>
            <p className="mt-6 max-w-xl text-xl leading-snug text-ink">
              {content.aboutUsShort || 'Uhud Builders Ltd. is a property developer based in Dhanmondi. We build apartment buildings for families, and we treat each one as an amanah: something entrusted to our care.'}
            </p>
          </div>
          {lead && <img src={lead.imageUrl} alt={`${lead.title} building design`} className="aspect-[4/5] max-h-[38rem] w-full object-cover" />}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.5fr] lg:gap-16 lg:px-8">
        <h2 className="display text-4xl text-bottle sm:text-5xl">How we choose where to build</h2>
        <div className="max-w-2xl space-y-5 text-lg text-muted">
          {content.aboutUsFull ? <p className="whitespace-pre-wrap">{content.aboutUsFull}</p> : (
            <>
              <p>A good apartment depends on what is outside it as much as what is inside. We look for plots near schools, bazaars, mosques, hospitals and bus routes, so the school run and the daily shopping stay short.</p>
              <p>Inside, we plan for how families actually live: separate bedrooms, a proper dining space, and balconies that bring in light and air. Our buildings are designed with a lift and a standby generator, because stairs and load shedding should not decide how you spend your day.</p>
              <p>You can ask us about a unit, its plan or the progress on site at any stage, by phone, on WhatsApp or in person at our office in West Dhanmondi.</p>
            </>
          )}
        </div>
      </section>

      <ScrollPhoto src="/images/site/veranda.webp" alt="An apartment veranda in afternoon sun, with plants and tea for two" className="h-[60vh] lg:h-[80vh]" />
      <p className="photo-note mx-auto max-w-7xl px-4 py-3 text-muted sm:px-8">Illustration, not a photo of a finished Uhud home.</p>

      <section className="bg-sky-light">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.5fr] lg:gap-16 lg:px-8">
          <h2 className="display text-4xl text-bottle sm:text-5xl">How we keep that trust</h2>
          <dl className="divide-y divide-bottle/20">
            {PROMISES.map(p => (
              <div key={p.title} className="grid gap-1 py-6 first:pt-0 last:pb-0 sm:grid-cols-[1fr_1.4fr] sm:gap-8">
                <dt className="text-xl font-semibold leading-snug text-ink">{p.title}</dt>
                <dd className="text-lg text-muted">{p.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {projects.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <h2 className="display text-4xl text-bottle sm:text-5xl">Where we are building</h2>
          <ul className="mt-8 divide-y divide-ink/15 border-y border-ink/15">
            {projects.map(p => (
              <li key={p.id}>
                <Link to={`/projects/${p.id}`} className="group grid items-center gap-x-8 gap-y-1 py-5 sm:grid-cols-[1.1fr_1.4fr_auto]">
                  <span className="text-2xl font-semibold text-ink decoration-primary decoration-2 underline-offset-4 group-hover:underline">{p.title}</span>
                  <span className="text-lg text-muted">{p.location}</span>
                  <span className="sm:w-48"><StatusTag status={p.status} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="on-dark bg-bottle text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <h2 className="display text-4xl sm:text-5xl">Buying with us, step by step</h2>
          <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t-2 border-white/40 pt-4">
                <h3 className="text-xl font-semibold">{i + 1}. {s.title}</h3>
                <p className="mt-2 text-white/80">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div>
          <h2 className="text-2xl font-semibold text-ink">Our mission</h2>
          <p className="mt-3 text-lg text-muted">To build safe, well-planned homes, and to deal honestly with the families who buy them.</p>
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-ink">Our vision</h2>
          <p className="mt-3 text-lg text-muted">To be a developer Dhaka families trust enough to recommend to their own relatives.</p>
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-ink">Visit the office</h2>
          <p className="mt-3 text-lg text-muted">
            <a href={mapsLink(contact.address)} target="_blank" rel="noreferrer" className="underline decoration-ink/30 underline-offset-4 hover:decoration-ink">{contact.address}</a>
          </p>
          <p className="mt-2 text-lg"><a href={telLink(contact.phone)} className="font-semibold text-primary underline-offset-4 hover:underline">{contact.phone}</a></p>
        </div>
      </section>
    </div>
  );
};

export default About;
