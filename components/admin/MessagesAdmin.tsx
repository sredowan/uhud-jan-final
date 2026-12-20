import React from 'react';
import { Mail, Phone, Trash2 } from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import { ContactMessage } from '../../types';
import { telLink, whatsappLink } from '../../lib/site';
import WhatsAppIcon from '../WhatsAppIcon';
import { PageTitle, useAdmin } from './ui';

export const messageTime = (m: ContactMessage) => new Date(m.date).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });

const MessagesAdmin: React.FC = () => {
  const { messages, settings, deleteMessage, markMessage } = useProjects();
  const { run, ask } = useAdmin();

  const remove = async (m: ContactMessage) => {
    if (await ask({ title: `Delete the message from ${m.name}?`, text: 'Their phone number and message will be gone for good.', action: 'Delete message' })) run(() => deleteMessage(m.id), 'Message deleted');
  };
  const whatsapp = (m: ContactMessage) => m.phone && whatsappLink({ ...settings, contact: { ...settings.contact, whatsapp: m.phone } }, `Assalamu alaikum ${m.name}, thank you for contacting Uhud Builders.`);

  return (
    <div className="max-w-4xl">
      <PageTitle title="Messages" text="Sent from the contact form on your website." />
      {messages.length === 0 && <p className="text-lg text-muted">No messages yet. When someone fills in the contact form, it appears here.</p>}
      <ul className="divide-y divide-ink/15 border-t border-ink/15">
        {messages.map(m => (
          <li key={m.id} className="py-7">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <h2 className="flex items-center gap-3 text-xl font-semibold text-ink">
                {m.name}
                {!m.read && <span className="rounded-full bg-primary px-3 pb-0 pt-0.5 text-base font-medium text-white">New</span>}
              </h2>
              <time dateTime={m.date} className="text-base text-muted">{messageTime(m)}</time>
            </div>
            <p className="mt-2 max-w-[70ch] whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{m.message}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              {m.phone && <a href={telLink(m.phone)} className="inline-flex items-center gap-2 font-medium text-[#017239] underline-offset-4 hover:underline"><Phone className="h-4 w-4" aria-hidden="true" /> {m.phone}</a>}
              {whatsapp(m) && <a href={whatsapp(m)!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-[#017239] underline-offset-4 hover:underline"><WhatsAppIcon className="h-4 w-4" /> WhatsApp</a>}
              {m.email && <a href={`mailto:${m.email}`} className="inline-flex items-center gap-2 font-medium text-[#017239] underline-offset-4 hover:underline"><Mail className="h-4 w-4" aria-hidden="true" /> {m.email}</a>}
              <button type="button" onClick={() => run(() => markMessage(m.id, !m.read))} className="text-muted underline-offset-4 hover:text-ink hover:underline sm:ml-auto">{m.read ? 'Mark as new' : 'Mark as read'}</button>
              <button type="button" onClick={() => remove(m)} aria-label={`Delete the message from ${m.name}`} className="rounded-lg p-1.5 text-muted hover:text-[#b3261e]"><Trash2 className="h-5 w-5" /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default MessagesAdmin;
