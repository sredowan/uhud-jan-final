import React, { useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Building2, ExternalLink, Home, Images, LogOut, Mail, Settings } from 'lucide-react';
import { useProjects } from '../context/ProjectContext';
import { authClient } from '../lib/auth-client';
import { usePageMeta } from '../lib/meta';
import { AdminToolsProvider, useAdmin } from '../components/admin/ui';
import Overview from '../components/admin/Overview';
import GalleryAdmin from '../components/admin/GalleryAdmin';
import ProjectsAdmin from '../components/admin/ProjectsAdmin';
import MessagesAdmin from '../components/admin/MessagesAdmin';
import SettingsAdmin from '../components/admin/SettingsAdmin';

const TABS = [
  { id: 'overview', label: 'Overview', Icon: Home },
  { id: 'gallery', label: 'Gallery', Icon: Images },
  { id: 'projects', label: 'Projects', Icon: Building2 },
  { id: 'messages', label: 'Messages', Icon: Mail },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

const Shell: React.FC = () => {
  const { messages, loadMessages, error } = useProjects();
  const { mayLeave, run } = useAdmin();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(t => t.id === params.get('tab')) ? params.get('tab')! : 'overview';
  const unread = messages.filter(m => !m.read).length;

  useEffect(() => { loadMessages(); }, [loadMessages]);

  const go = async (next: string, category?: string) => {
    if (!await mayLeave()) return;
    setParams({ tab: next, ...(category ? { category } : {}) });
    window.scrollTo(0, 0);
  };
  const signOut = async () => {
    if (!await mayLeave()) return;
    run(async () => {
      const { error: failed } = await authClient.signOut();
      if (failed) throw new Error('You could not be signed out. Try again.');
      window.location.assign('/login');
    });
  };

  return (
    <div className="min-h-screen bg-white font-sans lg:pl-64">
      <aside className="on-dark fixed inset-x-0 bottom-0 z-30 bg-bottle text-white lg:inset-y-0 lg:left-0 lg:right-auto lg:flex lg:w-64 lg:flex-col">
        <div className="hidden px-6 pb-8 pt-7 lg:block"><img src="/logo.png" alt="Uhud Builders" className="h-16 w-auto rounded-lg bg-white p-2" /></div>
        <nav aria-label="Admin" className="lg:flex-1">
          <ul className="flex lg:block lg:space-y-1 lg:pl-4">
            {TABS.map(({ id, label, Icon }) => (
              <li key={id} className="flex-1">
                <button type="button" onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined}
                  className={`relative flex w-full flex-col items-center gap-0.5 px-1 pb-2 pt-2.5 text-[0.9rem] leading-tight transition-colors lg:flex-row lg:gap-3 lg:rounded-l-full lg:px-5 lg:pb-2.5 lg:pt-3 lg:text-lg ${tab === id ? 'bg-white font-semibold text-bottle' : 'text-white/80 hover:text-white lg:hover:bg-white/10'}`}>
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  {label}
                  {id === 'messages' && unread > 0 && <span aria-label={`${unread} new`} className="absolute right-[calc(50%-1.6rem)] top-1 min-w-[1.35rem] rounded-full bg-[#e9b04a] px-1.5 text-center text-sm font-semibold leading-[1.35rem] text-ink lg:static lg:ml-auto">{unread}</span>}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden space-y-1 px-9 pb-7 lg:block">
          <a href="/" target="_blank" rel="noopener" className="flex items-center gap-3 py-2 text-white/80 hover:text-white"><ExternalLink className="h-5 w-5" aria-hidden="true" /> View website</a>
          <button type="button" onClick={signOut} className="flex items-center gap-3 py-2 text-white/80 hover:text-white"><LogOut className="h-5 w-5" aria-hidden="true" /> Sign out</button>
        </div>
      </aside>

      <main className="px-4 pb-28 pt-6 sm:px-8 lg:px-12 lg:pb-12 lg:pt-11">
        <div className="mb-6 flex items-center justify-between lg:hidden">
          <img src="/logo.png" alt="Uhud Builders" className="h-11 w-auto" />
          <div className="flex gap-1">
            <a href="/" target="_blank" rel="noopener" aria-label="View website" className="rounded-full p-2.5 text-muted hover:bg-sky-light"><ExternalLink className="h-5 w-5" /></a>
            <button type="button" onClick={signOut} aria-label="Sign out" className="rounded-full p-2.5 text-muted hover:bg-sky-light"><LogOut className="h-5 w-5" /></button>
          </div>
        </div>
        {error && <p role="alert" className="mb-6 rounded-lg bg-[#fbeceb] px-5 py-3 text-[#8c1d17]">Your website data could not be loaded. Check your internet and refresh the page.</p>}
        {tab === 'overview' && <Overview go={go} />}
        {tab === 'gallery' && <GalleryAdmin />}
        {tab === 'projects' && <ProjectsAdmin />}
        {tab === 'messages' && <MessagesAdmin />}
        {tab === 'settings' && <SettingsAdmin />}
      </main>
    </div>
  );
};

const Admin: React.FC = () => {
  const { loading } = useProjects();
  const { data: session, isPending } = authClient.useSession();
  usePageMeta('Admin | Uhud Builders', 'Manage the Uhud Builders website.');

  // Only the first load may hide the screen. Later checks must not, or half-written forms would be lost.
  if ((isPending && !session) || loading) return <p role="status" className="p-10 font-sans text-lg text-muted">Opening the admin</p>;
  if (!session) return <Navigate to="/login" replace />;
  return <AdminToolsProvider><Shell /></AdminToolsProvider>;
};

export default Admin;
