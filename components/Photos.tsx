import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useProjects } from '../context/ProjectContext';
import { GalleryItem } from '../types';
import { longDate, Month, photoDay, placeName, placeOf } from '../lib/gallery';

const useAlt = () => {
  const { projects, categories } = useProjects();
  return (p: GalleryItem) => p.caption || [placeName(placeOf(p), projects, categories) || 'Uhud Builders', longDate(photoDay(p))].filter(Boolean).join(', ');
};

/** Full-size view of one photo, with the next and previous ones a key, tap or swipe away. */
const PhotoViewer: React.FC<{ photos: GalleryItem[]; start: number; onClose: () => void }> = ({ photos, start, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(start);
  const touch = useRef(0);
  const { projects, categories } = useProjects();
  const alt = useAlt();
  const photo = photos[i];
  const move = useCallback((by: number) => setI(n => (n + by + photos.length) % photos.length), [photos.length]);

  useEffect(() => { const el = ref.current; el?.showModal(); return () => el?.close(); }, []);

  const arrow = 'absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/30 sm:block';
  return (
    <dialog
      ref={ref} data-lenis-prevent aria-label="Photo" className="photo-viewer on-dark"
      onCancel={e => { e.preventDefault(); onClose(); }}
      onKeyDown={e => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}
      onTouchStart={e => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={e => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50 && photos.length > 1) move(d < 0 ? 1 : -1); }}
    >
      <figure className="flex h-full flex-col">
        <div className="relative min-h-0 flex-1 p-4 sm:px-20 sm:pt-6" onClick={e => e.target === e.currentTarget && onClose()}>
          <img key={photo.id} src={photo.url} alt={alt(photo)} className="h-full w-full object-contain" onClick={e => e.stopPropagation()} />
          {photos.length > 1 && <>
            <button type="button" onClick={() => move(-1)} aria-label="Previous photo" className={`${arrow} left-4`}><ChevronLeft className="h-6 w-6" /></button>
            <button type="button" onClick={() => move(1)} aria-label="Next photo" className={`${arrow} right-4`}><ChevronRight className="h-6 w-6" /></button>
          </>}
        </div>
        <figcaption className="flex items-end justify-between gap-6 px-5 pb-6 pt-2 sm:px-20" aria-live="polite">
          <div>
            {photo.caption && <p className="text-xl font-semibold">{photo.caption}</p>}
            <p className="text-white/75">{[placeName(placeOf(photo), projects, categories), longDate(photoDay(photo))].filter(Boolean).join(', ')}</p>
          </div>
          {photos.length > 1 && <p className="shrink-0 text-white/75">{i + 1} of {photos.length}</p>}
        </figcaption>
      </figure>
      <button type="button" onClick={onClose} aria-label="Close photo" className="absolute right-4 top-4 rounded-full bg-ink/70 p-2.5 text-white hover:bg-ink"><X className="h-6 w-6" /></button>
    </dialog>
  );
};

const Photo: React.FC<{ photo: GalleryItem; onOpen: () => void; label?: string }> = ({ photo, onOpen, label }) => {
  const alt = useAlt();
  return (
    <li>
      <button type="button" onClick={onOpen} className="group block w-full cursor-zoom-in overflow-hidden bg-sky">
        <img src={photo.url} alt={alt(photo)} loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      </button>
      {photo.caption && <p className="mt-2 leading-snug text-ink">{photo.caption}</p>}
      {label && <p className={`text-base leading-snug text-muted ${photo.caption ? '' : 'mt-2'}`}>{label}</p>}
    </li>
  );
};

/** A plain grid of photos, newest first. */
export const PhotoGrid: React.FC<{ photos: GalleryItem[]; showPlace?: boolean }> = ({ photos, showPlace }) => {
  const { projects, categories } = useProjects();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((p, i) => <Photo key={p.id} photo={p} onOpen={() => setOpen(i)} label={showPlace ? placeName(placeOf(p), projects, categories) : undefined} />)}
      </ul>
      {open !== null && <PhotoViewer photos={photos} start={open} onClose={() => setOpen(null)} />}
    </>
  );
};

/** A building's photos month by month, newest month first, along a line that runs back in time. */
export const PhotoTimeline: React.FC<{ months: Month[] }> = ({ months }) => {
  const [open, setOpen] = useState<number | null>(null);
  const all = months.flatMap(m => m.photos);
  return (
    <>
      <ol className="photo-timeline">
        {months.map(m => (
          <li key={m.key}>
            <h3 className="photo-month"><span className="display block text-3xl text-bottle lg:text-4xl">{m.month}</span> <span className="text-xl text-muted">{m.year}</span></h3>
            <ul className="grid gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
              {m.photos.map(p => <Photo key={p.id} photo={p} onOpen={() => setOpen(all.indexOf(p))} />)}
            </ul>
          </li>
        ))}
      </ol>
      {open !== null && <PhotoViewer photos={all} start={open} onClose={() => setOpen(null)} />}
    </>
  );
};
