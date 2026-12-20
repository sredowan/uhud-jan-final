import React, { useState } from 'react';
import { useProjects } from '../../context/ProjectContext';
import { SiteSettings } from '../../types';
import { Field, FormSection, ImageField, inputClass, PageTitle, SaveBar, useAdmin, useUnsaved } from './ui';

type Group = 'contact' | 'social' | 'content' | 'homePage' | 'analytics' | 'seo';

const SettingsAdmin: React.FC = () => {
  const { settings, updateSettings } = useProjects();
  const { run } = useAdmin();
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const changed = JSON.stringify(form) !== JSON.stringify(settings);
  useUnsaved(changed);

  const put = (group: Group, key: string, value: unknown) => setForm(prev => ({ ...prev, [group]: { ...prev[group], [key]: value } }));
  const text = (group: Group, key: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    ({ ...props, value: (form[group] as any)?.[key] || '', onChange: (e: React.ChangeEvent<HTMLInputElement>) => put(group, key, e.target.value), className: inputClass });
  const area = (group: Group, key: string, rows: number) =>
    ({ rows, value: (form[group] as any)?.[key] || '', onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => put(group, key, e.target.value), className: inputClass });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await run(() => updateSettings(form), 'Settings saved. The website shows them now.');
    setSaving(false);
  };

  return (
    <form onSubmit={save}>
      <PageTitle title="Settings" text="Anything you leave empty keeps the wording the website has now." />

      <FormSection title="Contact details" text="Shown in the menu, the footer and on the contact page.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Phone"><input type="tel" {...text('contact', 'phone')} /></Field>
          <Field label="WhatsApp" hint="Leave empty to use the phone number."><input type="tel" {...text('contact', 'whatsapp')} /></Field>
          <Field label="Email"><input type="email" {...text('contact', 'email')} /></Field>
        </div>
        <Field label="Office address"><input {...text('contact', 'address')} /></Field>
      </FormSection>

      <FormSection title="Social pages" text="A link shows in the footer for each one you fill in.">
        <div className="grid gap-5 sm:grid-cols-2">
          {(['facebook', 'instagram', 'linkedin', 'twitter'] as const).map(k => (
            <Field key={k} label={{ facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', twitter: 'X (Twitter)' }[k]}><input type="url" {...text('social', k, { placeholder: 'https://' })} /></Field>
          ))}
        </div>
      </FormSection>

      <FormSection title="Homepage">
        <Field label="Headline"><textarea {...area('homePage', 'heroTitle', 2)} /></Field>
        <Field label="Text under the headline"><input {...text('homePage', 'heroSubtitle')} /></Field>
        <ImageField label="Opening picture" hint="Optional. This replaces the Dhaka night scene." value={form.homePage.heroImage} onChange={url => put('homePage', 'heroImage', url)} shape="aspect-video w-56" />
        <label className="flex items-center gap-3"><input type="checkbox" checked={form.homePage.showWhyChooseUs !== false} onChange={e => put('homePage', 'showWhyChooseUs', e.target.checked)} className="h-5 w-5 accent-primary" /> Show the promises section</label>
      </FormSection>

      <FormSection title="About page">
        <Field label="Opening paragraph"><textarea {...area('content', 'aboutUsShort', 3)} /></Field>
        <Field label="Main text"><textarea {...area('content', 'aboutUsFull', 8)} /></Field>
      </FormSection>

      <FormSection title="Logos">
        <div className="flex flex-wrap gap-x-12 gap-y-6">
          <ImageField label="Menu logo" value={form.headerLogo} onChange={url => setForm(prev => ({ ...prev, headerLogo: url || '/logo.png' }))} keepPng fit="contain" removable={form.headerLogo !== '/logo.png'} />
          <ImageField label="Footer logo" value={form.footerLogo} onChange={url => setForm(prev => ({ ...prev, footerLogo: url || '/logo.png' }))} keepPng fit="contain" removable={form.footerLogo !== '/logo.png'} />
          <ImageField label="Browser tab icon" hint="A square picture." value={form.seo.favicon} onChange={url => put('seo', 'favicon', url)} keepPng fit="contain" shape="h-20 w-20" />
        </div>
      </FormSection>

      <FormSection title="Google" text="How your homepage appears in search results.">
        <Field label="Title"><input maxLength={120} {...text('seo', 'siteTitle')} /></Field>
        <Field label="Description" hint="About 150 letters is a good length."><textarea maxLength={320} {...area('seo', 'metaDescription', 3)} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Search Console code"><input {...text('analytics', 'googleSearchConsole')} /></Field>
          <Field label="Facebook Pixel ID"><input {...text('analytics', 'facebookPixel')} /></Field>
        </div>
      </FormSection>

      <FormSection title="Legal pages">
        <Field label="Privacy policy"><textarea {...area('content', 'privacyPolicy', 6)} /></Field>
        <Field label="Terms of service"><textarea {...area('content', 'termsOfService', 6)} /></Field>
      </FormSection>

      <SaveBar show={changed} saving={saving} label="Save settings" onCancel={() => setForm(settings)} />
    </form>
  );
};

export default SettingsAdmin;
