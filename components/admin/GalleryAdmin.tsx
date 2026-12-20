import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ImagePlus, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import { GalleryItem } from '../../types';
import { byMonth, longDate, photoDay, Place, placeFields, placeName, placeOf, today } from '../../lib/gallery';
import { isPicture, photoDate, uploadPicture } from '../../lib/upload';
import { Field, inputClass, Modal, PageTitle, useAdmin, useUnsaved } from './ui';

interface Waiting { key: string; file: File; preview: string; day: string; caption: string; error?: string }

const photos = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`;

/** Asks for a category name, for a new one or to rename one. */
const NameDialog: React.FC<{ title: string; action: string; start?: string; onSave: (name: string) => Promise<unknown>; onClose: () => void }> = ({ title, action, start = '', onSave, onClose }) => {
  const { run } = useAdmin();
  const [name, setName] = useState(start);
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={async e => { e.preventDefault(); setBusy(true); if (await run(() => onSave(name))) onClose(); else setBusy(false); }}>
        <Field label="Category name"><input autoFocus required maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder="For example: Events" className={inputClass} /></Field>
        <button disabled={busy || !name.trim()} className="btn btn-primary mt-5 disabled:opacity-50">{action}</button>
      </form>
    </Modal>
  );
};

const PlaceSelect: React.FC<{ value: Place; onChange: (place: Place) => void; empty?: string; id?: string; className?: string; 'aria-label'?: string; disabled?: boolean }> = ({ value, onChange, empty = 'Choose a category', className = '', ...rest }) => {
  const { projects, categories } = useProjects();
  return (
    <select {...rest} value={value} onChange={e => onChange(e.target.value)} className={`${inputClass} ${className}`}>
      <option value="" disabled>{empty}</option>
      <optgroup label="Projects">{projects.map(p => <option key={p.id} value={`project:${p.id}`}>{p.title}</option>)}</optgroup>
      <optgroup label="Other categories">{categories.map(c => <option key={c.id} value={`category:${c.id}`}>{c.name}</option>)}</optgroup>
    </select>
  );
};

const EditPhoto: React.FC<{ photo: GalleryItem; onClose: () => void }> = ({ photo, onClose }) => {
  const { updatePhotos, deletePhotos } = useProjects();
  const { run, ask } = useAdmin();
  const [caption, setCaption] = useState(photo.caption || '');
  const [day, setDay] = useState(photoDay(photo));
  const [place, setPlace] = useState(placeOf(photo));
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (await run(() => updatePhotos([photo.id], { caption, takenAt: day, ...(place ? placeFields(place) : {}) }), 'Photo saved')) onClose();
    else setBusy(false);
  };
  const remove = async () => {
    if (!await ask({ title: 'Delete this photo?', text: 'It will disappear from the website and cannot be brought back.', action: 'Delete photo' })) return;
    if (await run(() => deletePhotos([photo.id]), 'Photo deleted')) onClose();
  };

  return (
    <Modal title="Edit photo" wide onClose={onClose}>
      <form onSubmit={save} className="grid gap-8 md:grid-cols-[1.25fr_1fr]">
        <img src={photo.url} alt="" className="max-h-[60vh] w-full rounded-lg bg-sky-light object-contain" />
        <div className="space-y-5">
          <Field label="Category"><PlaceSelect value={place} onChange={setPlace} /></Field>
          <Field label="Date taken"><input type="date" required max={today()} value={day} onChange={e => setDay(e.target.value)} className={inputClass} /></Field>
          <Field label="Caption" hint="Optional. Shown under the photo."><input value={caption} maxLength={500} onChange={e => setCaption(e.target.value)} className={inputClass} /></Field>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button disabled={busy} className="btn btn-primary disabled:opacity-60">Save photo</button>
            <button type="button" onClick={remove} className="btn !px-3 text-[#b3261e] hover:underline"><Trash2 className="h-5 w-5" aria-hidden="true" /> Delete</button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

const GalleryAdmin: React.FC = () => {
  const { projects, gallery, categories, addToGallery, updatePhotos, deletePhotos, addCategory, renameCategory, deleteCategory } = useProjects();
  const { run, say, ask } = useAdmin();
  const [params, setParams] = useSearchParams();
  const view = params.get('category') || '';

  const [waiting, setWaiting] = useState<Waiting[]>([]);
  const [target, setTarget] = useState<Place>('');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [over, setOver] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [editing, setEditing] = useState<GalleryItem | null>(null);
  const [naming, setNaming] = useState<'new' | 'rename' | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const previews = useRef<string[]>([]);

  useUnsaved(waiting.length > 0);
  useEffect(() => () => previews.current.forEach(URL.revokeObjectURL), []);

  const counts = useMemo(() => {
    const n: Record<string, number> = {};
    for (const g of gallery) { const p = placeOf(g) || 'none'; n[p] = (n[p] || 0) + 1; }
    return n;
  }, [gallery]);
  const shown = useMemo(() => gallery.filter(g => !view || (placeOf(g) || 'none') === view), [gallery, view]);
  const months = useMemo(() => byMonth(shown), [shown]);
  const currentCategory = categories.find(c => view === `category:${c.id}`);
  const viewName = view === 'none' ? 'Not sorted' : view ? placeName(view, projects, categories) : 'All photos';

  const open = (place: string) => {
    setPicked([]);
    if (place && place !== 'none') setTarget(place);
    setParams(prev => { const next = new URLSearchParams(prev); if (place) next.set('category', place); else next.delete('category'); return next; }, { replace: true });
  };

  const add = async (files: File[]) => {
    const good = files.filter(isPicture);
    if (good.length < files.length) say(good.length ? files.length - good.length === 1 ? 'One file is not a picture and was left out.' : `${files.length - good.length} files are not pictures and were left out.` : 'Those files are not pictures. Choose JPG, PNG or WebP files.', true);
    if (!waiting.length && view && view !== 'none') setTarget(view);
    const next = await Promise.all(good.map(async file => {
      const preview = URL.createObjectURL(file);
      previews.current.push(preview);
      return { key: preview, file, preview, day: await photoDate(file), caption: '' };
    }));
    setWaiting(prev => [...prev, ...next]);
  };

  const change = (key: string, fields: Partial<Waiting>) => setWaiting(prev => prev.map(w => w.key === key ? { ...w, ...fields } : w));

  const uploadAll = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = waiting, place = placeFields(target), name = placeName(target, projects, categories);
    let done = 0, failed = 0;
    setProgress({ done, total: list.length });
    for (const w of list) {
      try {
        await addToGallery({ url: await uploadPicture(w.file), caption: w.caption, takenAt: w.day, ...place });
        setWaiting(prev => prev.filter(x => x.key !== w.key));
      } catch (err: any) {
        failed++;
        change(w.key, { error: err.message });
      }
      setProgress({ done: ++done, total: list.length });
    }
    setProgress(null);
    if (failed) say(`${photos(failed)} could not be uploaded. The reason is shown under each one.`, true);
    else { say(`${photos(list.length)} added to ${name}`); open(target); }
  };

  const toggle = (ids: string[]) => setPicked(prev => ids.every(id => prev.includes(id)) ? prev.filter(id => !ids.includes(id)) : [...new Set([...prev, ...ids])]);

  const removePicked = async () => {
    if (!await ask({ title: `Delete ${photos(picked.length)}?`, text: `${picked.length === 1 ? 'It' : 'They'} will disappear from the website and cannot be brought back.`, action: `Delete ${photos(picked.length)}` })) return;
    if (await run(() => deletePhotos(picked), `${photos(picked.length)} deleted`)) setPicked([]);
  };

  const removeCategory = async () => {
    if (!currentCategory) return;
    if (counts[view]) return say(`Move or delete the ${photos(counts[view])} in ${currentCategory.name} first.`, true);
    if (!await ask({ title: `Delete the category ${currentCategory.name}?`, text: 'It has no photos, so nothing else is lost.', action: 'Delete category' })) return;
    if (await run(() => deleteCategory(currentCategory.id), 'Category deleted')) open('');
  };

  const row = (place: string, label: string) => (
    <li key={place || 'all'} className="shrink-0">
      <button type="button" onClick={() => open(place)} aria-current={view === place || undefined}
        className={`flex w-full items-baseline justify-between gap-3 whitespace-nowrap rounded-lg px-3.5 pb-1.5 pt-2 text-left lg:whitespace-normal ${view === place ? 'bg-sky font-semibold text-bottle' : 'text-ink hover:bg-sky-light'}`}>
        <span>{label}</span><span className={view === place ? '' : 'text-muted'}>{place ? counts[place] || 0 : gallery.length}</span>
      </button>
    </li>
  );

  return (
    <div
      onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={e => { e.preventDefault(); setOver(false); if (!progress) add([...e.dataTransfer.files]); }}
    >
      <PageTitle title="Gallery" text="Photos are grouped by category, and by the month they were taken.">
        <button type="button" disabled={!!progress} onClick={() => input.current?.click()} className="btn btn-primary disabled:opacity-60"><ImagePlus className="h-5 w-5" aria-hidden="true" /> Upload photos</button>
      </PageTitle>
      <input ref={input} type="file" multiple accept="image/*,.heic,.heif" className="hidden" data-testid="gallery-files" onChange={e => { add([...(e.target.files || [])]); e.target.value = ''; }} />

      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[14.5rem_minmax(0,1fr)]">
        <nav aria-label="Gallery categories" className="min-w-0">
          <ul className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:block lg:space-y-0.5 lg:p-0">
            {row('', 'All photos')}
            <li className="hidden px-3.5 pb-1 pt-5 text-base text-muted lg:block">Projects</li>
            {projects.map(p => row(`project:${p.id}`, p.title))}
            <li className="hidden px-3.5 pb-1 pt-5 text-base text-muted lg:block">Other categories</li>
            {categories.map(c => row(`category:${c.id}`, c.name))}
            {counts.none > 0 && row('none', 'Not sorted')}
            <li className="shrink-0"><button type="button" onClick={() => setNaming('new')} className="flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 pb-1.5 pt-2 font-medium text-[#017239] hover:bg-sky-light"><Plus className="h-4 w-4" aria-hidden="true" /> New category</button></li>
          </ul>
        </nav>

        <div className="min-w-0">
          {waiting.length > 0 && (
            <form onSubmit={uploadAll} className="mb-10 rounded-xl bg-sky-light p-5 sm:p-7">
              <h2 className="text-2xl font-semibold text-ink">{photos(waiting.length)} ready to upload</h2>
              <p className="mt-1 text-muted">Check the dates. They come from the camera when it saved one, otherwise from the file.</p>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label="Put them in"><PlaceSelect value={target} onChange={setTarget} disabled={!!progress} /></Field>
                <Field label="Use one date for all"><input type="date" max={today()} disabled={!!progress} value={waiting.every(w => w.day === waiting[0].day) ? waiting[0].day : ''} onChange={e => e.target.value && setWaiting(prev => prev.map(w => ({ ...w, day: e.target.value })))} className={inputClass} /></Field>
              </div>
              <ul className="mt-6 grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                {waiting.map((w, i) => (
                  <li key={w.key} className="flex gap-3">
                    <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-sky">
                      <img src={w.preview} alt="" onError={e => { e.currentTarget.style.display = 'none'; }} className="h-full w-full object-cover" />
                      {!progress && <button type="button" onClick={() => setWaiting(prev => prev.filter(x => x.key !== w.key))} aria-label={`Leave out ${w.file.name}`} className="absolute left-1.5 top-1.5 rounded-full bg-ink/80 p-1 text-white hover:bg-ink"><X className="h-4 w-4" /></button>}
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <input type="date" required max={today()} aria-label={`Date of photo ${i + 1}`} disabled={!!progress} value={w.day} onChange={e => change(w.key, { day: e.target.value })} className={inputClass} />
                      <input placeholder="Caption (optional)" maxLength={500} aria-label={`Caption of photo ${i + 1}`} disabled={!!progress} value={w.caption} onChange={e => change(w.key, { caption: e.target.value })} className={inputClass} />
                      {w.error && <p className="text-base leading-snug text-[#b3261e]">{w.error}</p>}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button disabled={!!progress || !target} className="btn btn-primary disabled:opacity-60">
                  {progress ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Uploading {Math.min(progress.done + 1, progress.total)} of {progress.total}</> : target ? `Upload to ${placeName(target, projects, categories)}` : 'Choose a category first'}
                </button>
                {!progress && <button type="button" onClick={() => input.current?.click()} className="btn btn-outline text-bottle">Add more</button>}
                {!progress && <button type="button" onClick={() => setWaiting([])} className="btn !px-3 text-muted hover:text-ink">Cancel</button>}
              </div>
            </form>
          )}

          <div className="mb-5 flex min-h-[2.5rem] flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold text-ink">{viewName}</h2>
            {currentCategory && (
              <div className="flex gap-1">
                <button type="button" onClick={() => setNaming('rename')} className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-ink hover:bg-sky-light"><Pencil className="h-4 w-4" aria-hidden="true" /> Rename</button>
                <button type="button" onClick={removeCategory} className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-ink hover:bg-sky-light"><Trash2 className="h-4 w-4" aria-hidden="true" /> Delete category</button>
              </div>
            )}
          </div>

          {shown.length === 0 && waiting.length === 0 && (
            <button type="button" onClick={() => input.current?.click()} className={`flex w-full flex-col items-center rounded-xl border-2 border-dashed px-6 py-16 text-center transition-colors ${over ? 'border-primary bg-sky' : 'border-ink/25 hover:border-primary hover:bg-sky-light'}`}>
              <ImagePlus className="h-9 w-9 text-primary" aria-hidden="true" />
              <span className="mt-3 text-xl font-semibold text-ink">{view && view !== 'none' ? `Add the first photos of ${viewName}` : 'Add your first photos'}</span>
              <span className="mt-1 max-w-md text-muted">Click to choose them, or drag them here from a folder. You can add many at once.</span>
            </button>
          )}
          {shown.length > 0 && over && <p className="mb-5 rounded-xl border-2 border-dashed border-primary bg-sky py-8 text-center text-xl font-semibold text-bottle">Drop the photos here</p>}

          {months.map(m => {
            const ids = m.photos.map(p => p.id);
            return (
              <section key={m.key} className="mb-9" aria-label={`${m.month} ${m.year}`}>
                <div className="mb-3 flex items-baseline gap-4 border-b border-ink/15 pb-1">
                  <h3 className="text-lg font-semibold text-ink">{m.month} {m.year}</h3>
                  <span className="text-base text-muted">{photos(m.photos.length)}</span>
                  <button type="button" onClick={() => toggle(ids)} className="ml-auto text-base text-muted underline-offset-4 hover:text-ink hover:underline">{ids.every(id => picked.includes(id)) ? 'Clear' : 'Select month'}</button>
                </div>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                  {m.photos.map(p => {
                    const on = picked.includes(p.id);
                    return (
                      <li key={p.id} className="relative">
                        <button type="button" onClick={() => setEditing(p)} aria-label={`Edit photo${p.caption ? `: ${p.caption}` : ''}, ${longDate(photoDay(p))}`} className={`block aspect-[4/3] w-full overflow-hidden rounded-lg bg-sky ${on ? 'ring-4 ring-primary' : ''}`}>
                          <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]" />
                        </button>
                        <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle([p.id])} aria-label="Select photo" className={`absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white shadow ${on ? 'bg-primary text-white' : 'bg-ink/35 text-transparent hover:text-white'}`}><Check className="h-4 w-4" /></button>
                        <p className="mt-1.5 truncate text-base leading-snug text-ink">{p.caption || <span className="text-muted">No caption</span>}</p>
                        {!view && <p className="truncate text-base leading-snug text-muted">{placeName(placeOf(p), projects, categories) || 'Not sorted'}</p>}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}

          {picked.length > 0 && (
            <div className="sticky bottom-[5.2rem] z-10 flex flex-wrap items-center gap-3 rounded-xl bg-bottle px-5 py-3 text-white shadow-xl lg:bottom-5">
              <span className="mr-auto font-semibold">{photos(picked.length)} selected</span>
              <div className="w-56"><PlaceSelect aria-label="Move the selected photos" empty="Move to" value="" onChange={async place => { if (await run(() => updatePhotos(picked, placeFields(place)), `${photos(picked.length)} moved to ${placeName(place, projects, categories)}`)) setPicked([]); }} /></div>
              <button type="button" onClick={removePicked} className="inline-flex items-center gap-2 px-2 py-2 hover:underline"><Trash2 className="h-5 w-5" aria-hidden="true" /> Delete</button>
              <button type="button" onClick={() => setPicked([])} className="px-2 py-2 text-white/80 hover:text-white hover:underline">Cancel</button>
            </div>
          )}
        </div>
      </div>

      {editing && <EditPhoto photo={editing} onClose={() => setEditing(null)} />}
      {naming === 'new' && <NameDialog title="New category" action="Create category" onClose={() => setNaming(null)} onSave={async name => { const made = await addCategory(name); open(`category:${made.id}`); say(`${made.name} created`); }} />}
      {naming === 'rename' && currentCategory && <NameDialog title="Rename category" action="Save name" start={currentCategory.name} onClose={() => setNaming(null)} onSave={name => renameCategory(currentCategory.id, name)} />}
    </div>
  );
};

export default GalleryAdmin;
