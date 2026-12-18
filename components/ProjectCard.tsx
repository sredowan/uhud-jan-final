import React from 'react';
import { Link } from 'react-router-dom';
import { Project } from '../types';
import { bedroomRange, sizeRange } from '../lib/site';
import StatusTag from './StatusTag';

const ProjectCard: React.FC<{ project: Project }> = ({ project }) => {
  const facts = [sizeRange(project), bedroomRange(project)].filter(Boolean).join(', ');

  return (
    <Link to={`/projects/${project.id}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-sky">
        <img src={project.imageUrl} alt={`${project.title} building design`} loading="lazy" className="h-full w-full object-cover" />
        {project.logoUrl && (
          <img src={project.logoUrl} alt="" className="absolute bottom-4 left-4 h-14 max-w-[40%] bg-white p-2 object-contain" />
        )}
      </div>
      <div className="pt-4">
        <StatusTag status={project.status} />
        <h3 className="mt-1 text-2xl font-semibold leading-tight text-ink decoration-primary decoration-2 underline-offset-4 group-hover:underline">{project.title}</h3>
        <p className="mt-1 text-muted">{project.location}</p>
        {facts && <p className="mt-1 text-ink">{facts}</p>}
      </div>
    </Link>
  );
};

export default ProjectCard;
