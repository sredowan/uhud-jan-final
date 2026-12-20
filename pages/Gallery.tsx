import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PhotoGrid, PhotoTimeline } from '../components/Photos';
import { useProjects } from '../context/ProjectContext';
import { byMonth, placeOf } from '../lib/gallery';
import { usePageMeta } from '../lib/meta';

const Gallery: React.FC = () => {
  const { gallery, projects, categories, loading } = useProjects();
  const [params, setParams] = useSearchParams();

  // Only categories that have something to show.
  const places = useMemo(() => {
    const used = new Set(gallery.map(placeOf));
    return [
      ...projects.map(p => ({ place: `project:${p.id}`, name: p.title })),
      ...categories.map(c => ({ place: `category:${c.id}`, name: c.name })),
    ].filter(p => used.has(p.place));
  }, [gallery, projects, categories]);

  const current = places.find(p => p.place === params.get('show'));
  const project = current && projects.find(p => `project:${p.id}` === current.place);
  const photos = current ? gallery.filter(g => placeOf(g) === current.place) : gallery;
  const months = useMemo(() => byMonth(photos), [photos]);

  usePageMeta(
    current ? `${current.name} photos | Uhud Builders` : 'Photo gallery | Uhud Builders',
    project ? `Photos of ${project.title} in ${project.location}, month by month, as the building goes up.` : 'Photos of Uhud Builders apartment projects in Dhaka, month by month.'
  );

  const tab = (place: string, name: string) => {
    const on = (current?.place || '') === place;
    return (
      <button key={place} type="button" aria-pressed={on} onClick={() => setParams(place ? { show: place } : {}, { replace: true, preventScrollReset: true })}
        className={`shrink-0 whitespace-nowrap rounded-full border-2 px-5 pb-1 pt-1.5 font-medium transition-colors ${on ? 'border-bottle bg-bottle text-white' : 'border-ink/20 text-ink hover:border-bottle'}`}>{name}</button>
    );
  };

  return (
    <div className="mx-auto min-h-[70vh] max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="display text-5xl text-bottle sm:text-6xl">Gallery</h1>
      {gallery.length === 0 ? (
        <p className="mt-4 max-w-xl text-lg text-muted">
          {loading ? 'Loading photos' : <>There are no photos here yet. You can see each building&rsquo;s design on the <Link to="/projects" className="font-semibold text-primary underline underline-offset-4">projects page</Link>.</>}
        </p>
      ) : (
        <>
          {places.length > 1 && (
            <div role="group" aria-label="Choose what to see" className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {tab('', 'All photos')}
              {places.map(p => tab(p.place, p.name))}
            </div>
          )}
          <div className="mt-10">
            {project ? (
              <>
                <p className="mb-10 max-w-2xl text-lg text-muted">{project.title}, {project.location}. Newest photos first. <Link to={`/projects/${project.id}`} className="font-semibold text-[#017239] underline underline-offset-4">See units and floor plans</Link></p>
                <PhotoTimeline key={project.id} months={months} />
              </>
            ) : <PhotoGrid key={current?.place || 'all'} photos={photos} showPlace={!current} />}
          </div>
        </>
      )}
    </div>
  );
};

export default Gallery;
