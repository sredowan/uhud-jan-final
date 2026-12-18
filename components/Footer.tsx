import React from 'react';
import { Facebook, Twitter, Instagram, Linkedin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import { mapsLink, telLink } from '../lib/site';

const Footer: React.FC = () => {
  const { settings, projects } = useProjects();
  const { contact, social } = settings;
  const socials = [
    { href: social.facebook, label: 'Facebook', Icon: Facebook },
    { href: social.twitter, label: 'Twitter', Icon: Twitter },
    { href: social.instagram, label: 'Instagram', Icon: Instagram },
    { href: social.linkedin, label: 'LinkedIn', Icon: Linkedin },
  ].filter(s => s.href);
  const link = 'text-white/75 underline-offset-4 hover:text-white hover:underline';

  return (
    <footer className="on-dark bg-bottle text-white">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6 sm:pb-10 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_0.7fr_1.3fr]">
          <div>
            <img src={settings.footerLogo || '/logo.png'} alt="Uhud Builders Ltd" className="h-14 w-auto bg-white p-2 object-contain" />
            <p className="mt-4 max-w-xs text-white/75">Apartment buildings for families in Dhaka.</p>
            {socials.length > 0 && (
              <div className="mt-5 flex gap-4">
                {socials.map(({ href, label, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="text-white/75 hover:text-white"><Icon className="h-5 w-5" /></a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="font-semibold">Projects</h2>
            <ul className="mt-3 space-y-2">
              {projects.slice(0, 5).map(p => <li key={p.id}><Link to={`/projects/${p.id}`} className={link}>{p.title}</Link></li>)}
              {projects.length === 0 && <li><Link to="/projects" className={link}>All projects</Link></li>}
            </ul>
          </div>

          <div>
            <h2 className="font-semibold">Company</h2>
            <ul className="mt-3 space-y-2">
              <li><Link to="/about" className={link}>About</Link></li>
              <li><Link to="/gallery" className={link}>Gallery</Link></li>
              <li><Link to="/contact" className={link}>Contact</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="font-semibold">Office</h2>
            <address className="mt-3 space-y-2 not-italic">
              <a href={mapsLink(contact.address)} target="_blank" rel="noreferrer" className={`block ${link}`}>{contact.address}</a>
              <a href={telLink(contact.phone)} className={`block ${link}`}>{contact.phone}</a>
              <a href={`mailto:${contact.email}`} className={`block ${link}`}>{contact.email}</a>
            </address>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/20 pt-6 text-base text-white/70 sm:flex-row sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Uhud Builders Ltd.</p>
          <div className="flex gap-6">
            <Link to="/privacy-policy" className={link}>Privacy policy</Link>
            <Link to="/terms-of-service" className={link}>Terms of service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
