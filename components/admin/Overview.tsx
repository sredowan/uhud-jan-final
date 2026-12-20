import React from 'react';
import { ImagePlus } from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import { longDate, photoDay } from '../../lib/gallery';
import { messageTime } from './MessagesAdmin';
import { PageTitle } from './ui';

const Overview: React.FC<{ go: (tab: string, category?: string) => void }> = ({ go }) => {
  const { projects, gallery, messages } = useProjects();
  const unread = messages.filter(m => !m.read);

  return (
    <div>
      <PageTitle title="Assalamu alaikum" text={unread.length ? `You have ${unread.length} new ${unread.length === 1 ? 'message' : 'messages'}.` : 'You have no new messages.'}>
        <button type="button" onClick={() => go('gallery')} className="btn btn-primary"><ImagePlus className="h-5 w-5" aria-hidden="true" /> Upload photos</button>
      </PageTitle>

      <div className="grid gap-x-14 gap-y-12 xl:grid-cols-[1.35fr_1fr]">
        <section aria-labelledby="progress">
          <h2 id="progress" className="text-2xl font-semibold text-ink">Project photos</h2>
          <p className="text-muted">Regular photos show buyers that the work is moving.</p>
          <ul className="mt-4 divide-y divide-ink/15 border-y border-ink/15">
            {projects.map(p => {
              const own = gallery.filter(g => g.projectId === p.id);
              return (
                <li key={p.id} className="flex items-center gap-4 py-4">
                  <img src={p.imageUrl} alt="" className="h-16 w-14 shrink-0 rounded-lg bg-sky object-cover" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold leading-tight text-ink">{p.title}</h3>
                    <p className="text-base text-muted">{own.length ? `${own.length} ${own.length === 1 ? 'photo' : 'photos'}, latest ${longDate(photoDay(own[0]))}` : 'No photos yet'}</p>
                  </div>
                  <button type="button" onClick={() => go('gallery', `project:${p.id}`)} className="btn btn-outline !px-4 !pb-1 !pt-1.5 text-bottle" aria-label={`Add photos to ${p.title}`}>{own.length ? 'Open' : 'Add photos'}</button>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="latest">
          <h2 id="latest" className="text-2xl font-semibold text-ink">Latest messages</h2>
          <p className="text-muted">From the contact form.</p>
          {messages.length === 0 ? <p className="mt-4 border-t border-ink/15 pt-4 text-muted">Nothing yet.</p> : (
            <ul className="mt-4 divide-y divide-ink/15 border-y border-ink/15">
              {messages.slice(0, 4).map(m => (
                <li key={m.id}>
                  <button type="button" onClick={() => go('messages')} className="block w-full py-3.5 text-left hover:bg-sky-light">
                    <span className="flex items-center gap-2 font-semibold text-ink">{!m.read && <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-label="New" />}{m.name}</span>
                    <span className="block truncate text-ink">{m.message}</span>
                    <span className="block text-base text-muted">{messageTime(m)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default Overview;
