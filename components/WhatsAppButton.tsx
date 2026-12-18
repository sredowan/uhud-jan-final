import React from 'react';
import { useLocation } from 'react-router-dom';
import { useProjects } from '../context/ProjectContext';
import { whatsappLink } from '../lib/site';
import WhatsAppIcon from './WhatsAppIcon';

const WhatsAppButton: React.FC = () => {
  const { settings, getProject } = useProjects();
  const { pathname } = useLocation();

  if (pathname.startsWith('/admin') || pathname.startsWith('/login')) return null;

  const project = getProject(pathname.match(/^\/projects\/([^/]+)/)?.[1] || '');
  const href = whatsappLink(
    settings,
    project ? `Assalamu alaikum, I would like to know more about ${project.title}.` : 'Assalamu alaikum, I would like to know more about your apartments.'
  );
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40 flex items-center gap-2.5 rounded-full bg-[#25d366] p-4 sm:pr-6 font-semibold text-[#06331a] shadow-[0_6px_20px_rgba(10,61,38,0.35)] transition-colors hover:bg-[#3be07a]"
    >
      <WhatsAppIcon className="h-7 w-7" />
      <span className="hidden sm:inline">Chat with us</span>
    </a>
  );
};

export default WhatsAppButton;
