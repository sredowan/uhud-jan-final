import React from 'react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../lib/meta';
import { useProjects } from '../context/ProjectContext';

const Gallery: React.FC = () => {
  const { gallery } = useProjects();
  usePageMeta('Photo gallery | Uhud Builders', 'Photos of Uhud Builders apartment projects in Dhaka.');

  return (
    <div className="mx-auto min-h-[70vh] max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="display text-5xl text-bottle sm:text-6xl">Gallery</h1>
      {gallery.length === 0 ? (
        <p className="mt-4 max-w-xl text-lg text-muted">
          There are no photos here yet. You can see each building&rsquo;s design on the <Link to="/projects" className="font-semibold text-primary underline underline-offset-4">projects page</Link>.
        </p>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map(item => (
            <figure key={item.id}>
              <img src={item.url} alt={item.caption || 'Uhud Builders project photo'} loading="lazy" className="aspect-[4/3] w-full bg-sky object-cover" />
              {item.caption && <figcaption className="mt-2 text-muted">{item.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </div>
  );
};

export default Gallery;
