import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, X } from 'lucide-react';
import { isPicture, uploadPicture } from '../../lib/upload';

export const inputClass = 'block w-full rounded-lg border border-ink/30 bg-white px-3.5 pb-2 pt-2.5 text-ink outline-none transition-colors placeholder:text-muted/70 hover:border-ink/50 focus:border-primary focus:ring-2 focus:ring-primary/25';

// --- Short confirmations, "are you sure" questions and unsaved changes, shared by every admin screen ---

interface Question { title: string; text: string; action: string }
interface AdminTools {
  /** Runs something that can fail and tells the person how it went. Resolves to true when it worked. */
  run: (work: () => Promise<unknown>, done?: string) => Promise<boolean>;
  say: (text: string, bad?: boolean) => void;
  ask: (question: Question) => Promise<boolean>;
  setDirty: (dirty: boolean) => void;
  mayLeave: () => Promise<boolean>;
}
const Tools = createContext<AdminTools | null>(null);
export const useAdmin = () => useContext(Tools)!;

export const AdminToolsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [note, setNote] = useState<{ text: string; bad: boolean; id: number } | null>(null);
  const [question, setQuestion] = useState<(Question & { answer: (yes: boolean) => void }) | null>(null);
  const dirty = useRef(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), note.bad ? 9000 : 4000);
    return () => clearTimeout(timer);
  }, [note]);

  // As a popover the message also shows on top of an open dialog.
  useEffect(() => {
    const el = box.current as any;
    if (!el?.showPopover) return;
    el.popover = 'manual';
    if (el.matches(':popover-open')) el.hidePopover();
    if (note) el.showPopover();
  }, [note]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const say = useCallback((text: string, bad = false) => setNote({ text, bad, id: Date.now() }), []);
  const ask = useCallback((q: Question) => new Promise<boolean>(resolve => setQuestion({ ...q, answer: yes => { setQuestion(null); resolve(yes); } })), []);
  const run = useCallback(async (work: () => Promise<unknown>, done?: string) => {
    try { await work(); if (done) say(done); return true; } catch (err: any) { say(err.message, true); return false; }
  }, [say]);
  const setDirty = useCallback((value: boolean) => { dirty.current = value; }, []);
  const mayLeave = useCallback(async () => {
    if (!dirty.current) return true;
    const yes = await ask({ title: 'Leave without saving?', text: 'The changes you made on this screen will be lost.', action: 'Leave without saving' });
    if (yes) dirty.current = false;
    return yes;
  }, [ask]);
  const [tools] = useState(() => ({ run, say, ask, setDirty, mayLeave }));

  return (
    <Tools.Provider value={tools}>
      {children}
      {question && (
        <Modal title={question.title} onClose={() => question.answer(false)}>
          <p className="text-muted">{question.text}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={() => question.answer(true)} className="btn bg-[#b3261e] text-white hover:bg-[#8c1d17]">{question.action}</button>
            <button type="button" autoFocus onClick={() => question.answer(false)} className="btn btn-outline text-bottle">Cancel</button>
          </div>
        </Modal>
      )}
      <div role="status" aria-live="polite" ref={box} className="admin-note">
        {note && (
          <div key={note.id} className={`flex items-start gap-3 rounded-lg px-5 pb-3 pt-3.5 text-white shadow-xl ${note.bad ? 'bg-[#8c1d17]' : 'bg-ink'}`}>
            {note.bad ? <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> : <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#6fe0a3]" aria-hidden="true" />}
            <span>{note.text}</span>
            <button type="button" onClick={() => setNote(null)} aria-label="Close message" className="-mr-2 ml-1 p-0.5 text-white/70 hover:text-white"><X className="h-5 w-5" /></button>
          </div>
        )}
      </div>
    </Tools.Provider>
  );
};

/** Tells the admin shell that this screen has changes that are not saved yet. */
export const useUnsaved = (dirty: boolean) => {
  const { setDirty } = useAdmin();
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);
};

// --- Building blocks ---

export const Modal: React.FC<{ title: string; onClose: () => void; wide?: boolean; children: React.ReactNode }> = ({ title, onClose, wide, children }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { const el = ref.current; el?.showModal(); return () => el?.close(); }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={e => { e.preventDefault(); onClose(); }} onMouseDown={e => e.target === ref.current && onClose()} className={`admin-modal ${wide ? 'max-w-4xl' : 'max-w-md'}`}>
      <div className="p-6 sm:p-8">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={id} className="text-2xl font-semibold leading-tight text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 rounded-full p-2 text-muted hover:bg-sky-light hover:text-ink"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
};

export const PageTitle: React.FC<{ title: string; text?: string; children?: React.ReactNode }> = ({ title, text, children }) => (
  <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
    <div>
      <h1 className="display text-4xl text-bottle sm:text-5xl">{title}</h1>
      {text && <p className="mt-1 max-w-2xl text-muted">{text}</p>}
    </div>
    {children && <div className="flex flex-wrap gap-3">{children}</div>}
  </header>
);

export const Field: React.FC<{ label: string; hint?: React.ReactNode; className?: string; children: React.ReactElement }> = ({ label, hint, className = '', children }) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-medium text-ink">{label}</label>
      {React.cloneElement(children, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-base leading-snug text-muted">{hint}</p>}
    </div>
  );
};

/** A row of a long form: what it is about on the left, the fields on the right. */
export const FormSection: React.FC<{ title: string; text?: string; children: React.ReactNode }> = ({ title, text, children }) => (
  <section className="grid gap-x-12 gap-y-5 border-t border-ink/15 py-9 xl:grid-cols-[16rem_minmax(0,44rem)]">
    <div>
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      {text && <p className="mt-1 text-base leading-snug text-muted">{text}</p>}
    </div>
    <div className="space-y-5">{children}</div>
  </section>
);

export const SaveBar: React.FC<{ show: boolean; saving: boolean; label: string; onCancel: () => void; cancelLabel?: string }> = ({ show, saving, label, onCancel, cancelLabel = 'Undo changes' }) => show ? (
  <div className="sticky bottom-[4.6rem] z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-ink/15 bg-white px-4 py-4 sm:-mx-8 sm:px-8 lg:bottom-0 lg:-mx-12 lg:px-12">
    <button type="submit" disabled={saving} className="btn btn-primary disabled:opacity-60">{saving && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}{saving ? 'Saving' : label}</button>
    <button type="button" onClick={onCancel} disabled={saving} className="btn text-muted hover:text-ink">{cancelLabel}</button>
  </div>
) : null;

export const ImageField: React.FC<{ label: string; value?: string; hint?: string; onChange: (url: string) => void; keepPng?: boolean; shape?: string; fit?: 'cover' | 'contain'; removable?: boolean }> = ({ label, value, hint, onChange, keepPng, shape = 'aspect-[4/3] w-40', fit = 'cover', removable = true }) => {
  const { run, say } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const send = async (file?: File) => {
    if (!file) return;
    if (!isPicture(file)) return say('That is not a picture. Choose a JPG, PNG or WebP file.', true);
    setBusy(true);
    await run(async () => onChange(await uploadPicture(file, keepPng)));
    setBusy(false);
  };

  return (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 font-medium text-ink">{label}</p>
      <div
        onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); send(e.dataTransfer.files[0]); }}
        className="flex flex-wrap items-center gap-4"
      >
        <div className={`${shape} flex shrink-0 items-center justify-center overflow-hidden rounded-lg border ${over ? 'border-primary bg-sky' : value ? 'border-ink/15 bg-sky-light' : 'border-dashed border-ink/35 bg-sky-light'}`}>
          {busy ? <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
            : value ? <img src={value} alt="" className={`h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain p-2'}`} />
              : <ImagePlus className="h-7 w-7 text-muted" aria-hidden="true" />}
        </div>
        <div className="flex flex-col items-start gap-1">
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn btn-outline !px-5 !pb-1 !pt-1.5 text-bottle disabled:opacity-60">{busy ? 'Uploading' : value ? 'Change picture' : 'Upload picture'}</button>
          {value && removable && !busy && <button type="button" onClick={() => onChange('')} className="px-5 py-1 text-base text-muted underline underline-offset-4 hover:text-ink">Remove</button>}
        </div>
        <input ref={input} type="file" accept="image/*,.heic,.heif" className="hidden" onChange={e => { send(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {hint && <p className="mt-1.5 text-base leading-snug text-muted">{hint}</p>}
    </div>
  );
};
