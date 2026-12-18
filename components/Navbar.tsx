import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Phone, Menu, X } from 'lucide-react';
import { useProjects } from '../context/ProjectContext';
import { telLink } from '../lib/site';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/projects', label: 'Projects' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

const Navbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { settings } = useProjects();

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-white">
      <div className="mx-auto flex h-[4.75rem] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" onClick={() => setIsOpen(false)}>
          <img src={settings.headerLogo || '/logo.png'} alt="Uhud Builders Ltd, home" className="h-11 w-auto object-contain" />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {LINKS.map(l => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `border-b-2 py-1 font-medium transition-colors ${isActive ? 'border-primary text-ink' : 'border-transparent text-muted hover:text-ink'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <a href={telLink(settings.contact.phone)} className="hidden items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-white transition-colors hover:bg-bottle lg:flex">
          <Phone className="h-4 w-4" aria-hidden="true" />
          {settings.contact.phone}
        </a>

        <button
          onClick={() => setIsOpen(o => !o)}
          aria-expanded={isOpen}
          aria-controls="mobile-menu"
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          className="-mr-2 p-2 text-ink lg:hidden"
        >
          {isOpen ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}
        </button>
      </div>

      {isOpen && (
        <nav id="mobile-menu" aria-label="Main" className="border-t border-ink/10 bg-white px-4 pb-6 pt-2 lg:hidden">
          {LINKS.map(l => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) => `block py-3 text-xl font-medium ${isActive ? 'text-primary' : 'text-ink'}`}
            >
              {l.label}
            </NavLink>
          ))}
          <a href={telLink(settings.contact.phone)} className="mt-4 flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-3.5 font-semibold text-white">
            <Phone className="h-5 w-5" aria-hidden="true" />
            Call {settings.contact.phone}
          </a>
        </nav>
      )}
    </header>
  );
};

export default Navbar;
