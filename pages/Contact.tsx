import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { mapsLink, telLink, whatsappLink } from '../lib/site';
import { usePageMeta } from '../lib/meta';
import { useProjects } from '../context/ProjectContext';

const Contact: React.FC = () => {
  const { settings, addMessage } = useProjects();
  const [params] = useSearchParams();
  const project = params.get('project');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: project ? `I would like to visit ${project}.` : ''
  });
  const [failed, setFailed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFailed(false);
    try {
      await addMessage(formData);
      setSubmitted(true);
      setFormData({ name: '', email: '', phone: '', message: '' });
    } catch (error) {
      setFailed(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const { contact } = settings;
  usePageMeta('Contact Uhud Builders | Book a site visit in Dhaka', 'Call, message or visit Uhud Builders in West Dhanmondi, Dhaka, to ask about apartments or book a site visit.');
  const whatsapp = whatsappLink(settings, project ? `Assalamu alaikum, I would like to visit ${project}.` : undefined);
  const field = 'mt-1.5 w-full rounded border border-ink/35 bg-white px-4 py-3 text-ink focus:border-primary';
  const detail = 'underline decoration-ink/30 underline-offset-4 hover:decoration-ink';

  return (
    <div className="mx-auto grid max-w-7xl gap-14 px-4 py-14 sm:px-6 lg:grid-cols-[1.5fr_1fr] lg:gap-20 lg:px-8">
      <div>
        <h1 className="display text-5xl text-bottle sm:text-6xl">{project ? 'Book a site visit' : 'Contact us'}</h1>
        <p className="mt-4 max-w-xl text-lg text-muted">Leave your number and we will call you back. For a quicker answer, phone or message us on WhatsApp.</p>

        {submitted ? (
          <div role="status" className="mt-10 bg-sky-light p-8">
            <h2 className="text-2xl font-semibold text-ink">Message sent</h2>
            <p className="mt-2 text-lg text-muted">We will reply using the details you gave us.</p>
            <button onClick={() => setSubmitted(false)} className="mt-5 font-semibold text-primary underline underline-offset-4">Send another message</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-10 space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label htmlFor="name" className="font-medium text-ink">Full name</label>
                <input type="text" id="name" name="name" autoComplete="name" required className={field} value={formData.name} onChange={handleChange} />
              </div>
              <div>
                <label htmlFor="phone" className="font-medium text-ink">Phone number</label>
                <input type="tel" id="phone" name="phone" autoComplete="tel" required className={field} value={formData.phone} onChange={handleChange} />
              </div>
            </div>
            <div>
              <label htmlFor="email" className="font-medium text-ink">Email address</label>
              <input type="email" id="email" name="email" autoComplete="email" required className={field} value={formData.email} onChange={handleChange} />
            </div>
            <div>
              <label htmlFor="message" className="font-medium text-ink">Message</label>
              <textarea id="message" name="message" rows={5} required className={field} value={formData.message} onChange={handleChange} />
            </div>
            {failed && <p role="alert" className="font-medium text-red-700">Your message was not sent. Try again, or call {contact.phone}.</p>}
            <button type="submit" disabled={isSubmitting} className="rounded-full bg-primary px-8 py-3.5 font-semibold text-white transition-colors hover:bg-bottle disabled:opacity-70">
              {isSubmitting ? 'Sending' : 'Send message'}
            </button>
          </form>
        )}
      </div>

      <dl className="space-y-8 self-start bg-sky-light p-8 text-lg lg:mt-4">
        <div>
          <dt className="font-semibold text-ink">Phone</dt>
          <dd className="mt-1 text-2xl font-semibold text-primary"><a href={telLink(contact.phone)} className="underline-offset-4 hover:underline">{contact.phone}</a></dd>
        </div>
        {whatsapp && (
          <div>
            <dt className="font-semibold text-ink">WhatsApp</dt>
            <dd className="mt-1 text-muted"><a href={whatsapp} target="_blank" rel="noopener noreferrer" className={detail}>Start a chat</a></dd>
          </div>
        )}
        <div>
          <dt className="font-semibold text-ink">Email</dt>
          <dd className="mt-1 break-words text-muted"><a href={`mailto:${contact.email}`} className={detail}>{contact.email}</a></dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">Office</dt>
          <dd className="mt-1 text-muted"><a href={mapsLink(contact.address)} target="_blank" rel="noreferrer" className={detail}>{contact.address}</a></dd>
        </div>
      </dl>
    </div>
  );
};

export default Contact;
