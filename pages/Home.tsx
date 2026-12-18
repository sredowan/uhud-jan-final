import React from 'react';
import { Link } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import StreetHero from '../components/StreetHero';
import ProjectWalk from '../components/ProjectWalk';
import PlanTour from '../components/PlanTour';
import ScrollPhoto from '../components/ScrollPhoto';
import OpeningPhoto from '../components/OpeningPhoto';
import WhatsAppIcon from '../components/WhatsAppIcon';
import { telLink, whatsappLink } from '../lib/site';
import { usePageMeta } from '../lib/meta';
import { FAQS } from '../lib/faqs';

export const PROMISES = [
  { title: 'Materials we can name', text: 'We build with BSRM steel and Lafarge Holcim cement. Ask us what is going into your building and we will tell you.' },
  { title: 'A handover date we work to', text: 'Each project is planned and tracked against its handover date, so you can plan your move.' },
  { title: 'A layout that suits your family', text: 'Tell us early and we can look at adjusting the inside of your apartment to fit how you live.' },
];

const AREAS = [
  { name: 'Mohammadpur', project: 'lqCkzVoEH0xrHScA5ARS', text: 'Uhud Mayer Badon stands on Babri Mosque Road in Jafrabad, in front of the Babri Masjid. Schools, madrasas, the bazaar and the Mohammadpur, Shankar and Basila bus stands are all close.' },
  { name: 'Hazaribagh', project: '0eKXTEZBVrZV4b71gl4q', text: 'Uhud Hafeez Palace is in Enayetganj, with two-bedroom homes for smaller families. Uhud Sarkar Garder is coming to Moneshwar Road, near BGB Gate No. 5.' },
  { name: 'Dhanmondi', project: '5ab3a58d-0579-45f2-bc30-5e3d93e2df79', text: 'Uhud Tower is our upcoming project here. Our office is in West Dhanmondi too, so you can sit down with us and look at the plans.' },
];

const Home: React.FC = () => {
  const { projects, settings } = useProjects();
  const { homePage, content, contact } = settings;
  const whatsapp = whatsappLink(settings, 'Assalamu alaikum, I would like to know more about your apartments.');
  const planProject = projects.find(p => p.id === '0eKXTEZBVrZV4b71gl4q');

  usePageMeta(
    settings.seo?.siteTitle || 'Apartments in Dhaka | Uhud Builders Ltd',
    settings.seo?.metaDescription || 'New two and three-bedroom apartments in Mohammadpur, Hazaribagh and Dhanmondi, Dhaka. See unit sizes and floor plans from Uhud Builders and book a site visit.',
    {
      image: '/images/uhud-hafeez.png',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: 'Uhud Builders Ltd',
            url: window.location.origin,
            logo: `${window.location.origin}/logo.png`,
            telephone: contact.phone,
            email: contact.email,
            address: { '@type': 'PostalAddress', streetAddress: contact.address, addressLocality: 'Dhaka', addressCountry: 'BD' },
          },
          { '@type': 'FAQPage', mainEntity: FAQS.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
        ],
      },
    }
  );

  return (
    <div>
      <StreetHero
        title={homePage?.heroTitle || 'Apartments in Dhaka,\nbuilt as an amanah'}
        subtitle={homePage?.heroSubtitle || content.aboutUsShort || 'An amanah is something entrusted to your care. That is how we treat every family home we build in Mohammadpur, Hazaribagh and Dhanmondi.'}
        projects={projects}
        image={homePage?.heroImage}
      />

      {projects.length > 0 && <ProjectWalk projects={projects.slice(0, 5)} />}

      <PlanTour projectId={planProject?.id} />

      <OpeningPhoto
        src="/images/site/interior.webp"
        alt="Living and dining room of a Dhaka family apartment in morning light, with a balcony beyond"
        title="Morning light, and room for everyone"
        text="Separate bedrooms, a proper dining space and balconies that bring in fresh air."
      />

      {homePage?.showWhyChooseUs !== false && (
        <section className="bg-sky-light">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:py-32">
            <ScrollPhoto src="/images/site/structure.webp" alt="Steel reinforcement and concrete columns on a building site" className="aspect-[4/3] lg:aspect-[4/5]" />
            <div className="self-center">
              <h2 className="display text-[clamp(2.2rem,4.2vw,4rem)] text-bottle">A trust is kept in the details</h2>
              <dl className="mt-10 space-y-8">
                {PROMISES.map(p => (
                  <div key={p.title}>
                    <dt className="text-2xl font-semibold leading-snug text-ink">{p.title}</dt>
                    <dd className="mt-1 max-w-lg text-lg text-muted">{p.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-8 lg:py-32">
        <h2 className="display max-w-3xl text-[clamp(2.2rem,4.2vw,4rem)] text-bottle">Near the masjid, the school and the bazaar</h2>
        <p className="mt-4 max-w-xl text-lg text-muted sm:text-xl">We build in neighbourhoods where daily life is already close by.</p>
        <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-12">
          {AREAS.map(a => (
            <div key={a.name} className="flex flex-col items-start border-t-2 border-bottle pt-5">
              <h3 className="text-2xl font-semibold text-ink">Apartments in {a.name}</h3>
              <p className="mt-2 text-lg text-muted">{a.text}</p>
              {projects.some(p => p.id === a.project) && (
                <Link to={`/projects/${a.project}`} className="mt-4 font-semibold text-primary underline decoration-2 underline-offset-4 hover:text-bottle">
                  See {projects.find(p => p.id === a.project)?.title}
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="bg-sky-light">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:gap-20 lg:py-28">
          <h2 className="display text-[clamp(2.2rem,4.2vw,4rem)] text-bottle">Questions families ask us</h2>
          <div className="divide-y divide-bottle/20 border-y border-bottle/20">
            {FAQS.map(f => (
              <details key={f.q} className="faq group" name="faq">
                <summary className="flex items-center justify-between gap-6 py-5 text-xl font-semibold text-ink">{f.q}</summary>
                <p className="max-w-2xl pb-6 text-lg text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="closing has-photo on-dark" style={{ '--photo': 'url(/images/site/dusk.webp)' } as React.CSSProperties}>
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-8 lg:py-40">
          <h2 className="display max-w-3xl text-[clamp(2.6rem,6vw,5.2rem)]">We would be glad to welcome you</h2>
          <p className="mt-5 max-w-xl text-xl text-white/85">Come for tea at our Dhanmondi office, or meet us at the site. Call to choose a time.</p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a href={telLink(contact.phone)} className="btn btn-light text-xl">Call {contact.phone}</a>
            {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-outline text-xl"><WhatsAppIcon className="h-6 w-6" /> Message on WhatsApp</a>}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
