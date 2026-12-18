import React, { useState } from 'react';
import { useProjects } from '../context/ProjectContext';
import ProjectCard from '../components/ProjectCard';
import { Project } from '../types';
import { usePageMeta } from '../lib/meta';

const LABELS: Record<Project['status'], string> = { Ongoing: 'Under construction', Upcoming: 'Upcoming', Completed: 'Completed' };

const Projects: React.FC = () => {
  const { projects, loading, error } = useProjects();
  const [filter, setFilter] = useState<Project['status'] | null>(null);

  usePageMeta('Projects in Mohammadpur, Hazaribagh and Dhanmondi | Uhud Builders', 'Apartment projects by Uhud Builders in Dhaka: locations, unit sizes, floor plans and building status for each one.');

  const statuses = (Object.keys(LABELS) as Project['status'][]).filter(s => projects.some(p => p.status === s));
  const shown = filter ? projects.filter(p => p.status === filter) : projects;
  const chip = (active: boolean) =>
    `rounded-full border-2 px-5 py-1.5 font-medium transition-colors ${active ? 'border-bottle bg-bottle text-white' : 'border-ink/20 text-ink hover:border-bottle'}`;

  return (
    <div className="mx-auto min-h-[70vh] max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="display text-5xl text-bottle sm:text-6xl">Our projects in Dhaka</h1>
      <p className="mt-4 max-w-xl text-lg text-muted">Open a project to see its unit sizes, floor plans and what is nearby.</p>

      {statuses.length > 1 && (
        <div role="group" aria-label="Filter projects" className="mt-8 flex flex-wrap gap-2">
          <button onClick={() => setFilter(null)} aria-pressed={!filter} className={chip(!filter)}>All</button>
          {statuses.map(s => <button key={s} onClick={() => setFilter(s)} aria-pressed={filter === s} className={chip(filter === s)}>{LABELS[s]}</button>)}
        </div>
      )}

      {shown.length > 0 ? (
        <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(p => <ProjectCard key={p.id} project={p} />)}
        </div>
      ) : (
        <p className="mt-12 text-lg text-muted" role="status">
          {loading ? 'Loading projects' : error ? 'Projects could not be loaded. Check your connection and refresh the page.' : 'No projects are listed yet. Call us to ask what is coming up.'}
        </p>
      )}
    </div>
  );
};

export default Projects;
