import React, { forwardRef, useRef } from 'react';
import { Maximize2, X } from 'lucide-react';

/** Full-screen view of a floor plan. On phones the plan stays wide enough to read and scrolls sideways. */
export const PlanDialog = forwardRef<HTMLDialogElement, { src: string; alt: string }>(({ src, alt }, ref) => (
  <dialog data-lenis-prevent ref={ref} className="plan-viewer" aria-label={alt} onClick={e => e.target === e.currentTarget && e.currentTarget.close()}>
    <button type="button" onClick={e => (e.currentTarget.closest('dialog') as HTMLDialogElement).close()} className="fixed right-4 top-4 z-10 inline-flex items-center gap-2 rounded-full bg-bottle px-5 py-2.5 font-semibold text-white">
      <X className="h-5 w-5" aria-hidden="true" /> Close
    </button>
    <img src={src} alt={alt} className="mx-auto h-full min-w-[56rem] max-w-none object-contain lg:min-w-0 lg:w-full" />
  </dialog>
));

/** A floor plan that opens full screen when pressed. */
const PlanFigure: React.FC<{ src: string; alt: string; caption?: string }> = ({ src, alt, caption }) => {
  const viewer = useRef<HTMLDialogElement>(null);
  return (
    <figure>
      <button type="button" onClick={() => viewer.current?.showModal()} className="group block w-full cursor-zoom-in border border-ink/15 bg-plan">
        <img src={src} alt={alt} loading="lazy" decoding="async" className="mx-auto max-h-[75svh] w-auto max-w-full" />
        <span className="flex items-center justify-center gap-2 border-t border-ink/15 bg-white px-3 py-2.5 font-medium text-bottle group-hover:underline">
          <Maximize2 className="h-4 w-4" aria-hidden="true" /> View full size
        </span>
      </button>
      {caption && <figcaption className="mt-3 text-xl font-semibold text-ink">{caption}</figcaption>}
      <PlanDialog ref={viewer} src={src} alt={alt} />
    </figure>
  );
};

export default PlanFigure;
