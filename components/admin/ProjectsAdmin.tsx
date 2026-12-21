import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, Images, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import { BuildingPlan, Project, UnitConfig } from '../../types';
import StatusTag from '../StatusTag';
import { Field, FormSection, ImageField, inputClass, PageTitle, SaveBar, useAdmin, useUnsaved } from './ui';

const BLANK: Project = { id: '', title: '', location: '', price: '', description: '', status: 'Upcoming', imageUrl: '', logoUrl: '', units: [], buildingAmenities: [], buildingPlans: [] };

const ProjectForm: React.FC<{ project: Project; onClose: () => void }> = ({ project, onClose }) => {
  const { addProject, updateProject } = useProjects();
  const { run, say, mayLeave } = useAdmin();
  const [start] = useState(() => JSON.stringify(project));
  const [form, setForm] = useState<Project>(project);
  const [amenity, setAmenity] = useState('');
  const [saving, setSaving] = useState(false);
  const changed = JSON.stringify(form) !== start;
  useUnsaved(changed);

  const set = (fields: Partial<Project>) => setForm(prev => ({ ...prev, ...fields }));
  const plans = form.buildingPlans || [];
  const setPlan = (i: number, fields: Partial<BuildingPlan>) => set({ buildingPlans: plans.map((p, j) => j === i ? { ...p, ...fields } : p) });
  const setUnit = (i: number, fields: Partial<UnitConfig>) => setForm(prev => ({ ...prev, units: prev.units.map((u, j) => j === i ? { ...u, ...fields } : u) }));
  const addAmenity = () => {
    const name = amenity.trim();
    if (name && !form.buildingAmenities.includes(name)) set({ buildingAmenities: [...form.buildingAmenities, name] });
    setAmenity('');
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.imageUrl) return say('Add a main picture before saving.', true);
    if (plans.some(p => !p.image)) return say('Add a picture to each whole-floor plan, or remove the ones you do not need.', true);
    setSaving(true);
    const ok = await run(() => form.id ? updateProject(form) : addProject(form), form.id ? `${form.title} saved` : `${form.title} added to the website`);
    setSaving(false);
    if (ok) onClose();
  };
  const leave = async () => { if (await mayLeave()) onClose(); };

  return (
    <form onSubmit={save}>
      <button type="button" onClick={leave} className="mb-4 inline-flex items-center gap-2 font-medium text-bottle underline-offset-4 hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> All projects</button>
      <PageTitle title={form.id ? project.title : 'New project'} />

      <FormSection title="The basics">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Project name"><input required maxLength={255} value={form.title} onChange={e => set({ title: e.target.value })} className={inputClass} /></Field>
          <Field label="Stage"><select value={form.status} onChange={e => set({ status: e.target.value as Project['status'] })} className={inputClass}><option value="Upcoming">Upcoming</option><option value="Ongoing">Under construction</option><option value="Completed">Completed</option></select></Field>
          <Field label="Location"><input required maxLength={255} value={form.location} onChange={e => set({ location: e.target.value })} className={inputClass} /></Field>
          <Field label="Price" hint="Leave empty to show “On request”."><input maxLength={255} value={form.price || ''} onChange={e => set({ price: e.target.value })} className={inputClass} /></Field>
        </div>
      </FormSection>

      <FormSection title="Pictures" text="For photos of the building work, use the Gallery.">
        <div className="flex flex-wrap gap-x-12 gap-y-6">
          <ImageField label="Main picture" hint="A tall picture works best." value={form.imageUrl} onChange={imageUrl => set({ imageUrl })} keepPng shape="aspect-[4/5] w-40" removable={false} />
          <ImageField label="Project logo" hint="Optional." value={form.logoUrl} onChange={logoUrl => set({ logoUrl })} keepPng fit="contain" />
        </div>
      </FormSection>

      <FormSection title="Description" text="End a line with a colon to make it a heading. Start a line with two spaces to put it in a list.">
        <Field label="About the project"><textarea required rows={12} value={form.description} onChange={e => set({ description: e.target.value })} className={`${inputClass} leading-relaxed`} /></Field>
      </FormSection>

      <FormSection title="Units and floor plans" text="One entry for each type of apartment.">
        {form.units.map((u, i) => (
          <fieldset key={i} className="rounded-xl bg-sky-light p-5">
            <legend className="sr-only">{u.name}</legend>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Unit name"><input required maxLength={100} value={u.name} onChange={e => setUnit(i, { name: e.target.value })} className={inputClass} /></Field>
              <Field label="Size in sq ft"><input maxLength={100} value={u.size} onChange={e => setUnit(i, { size: e.target.value })} className={inputClass} /></Field>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 sm:gap-5">
              {(['bedrooms', 'bathrooms', 'balconies'] as const).map(k => (
                <Field key={k} label={k[0].toUpperCase() + k.slice(1)}><input type="number" min={0} max={20} value={u[k]} onChange={e => setUnit(i, { [k]: Number(e.target.value) })} className={inputClass} /></Field>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
              <ImageField label="Floor plan" value={u.floorPlanImage} onChange={floorPlanImage => setUnit(i, { floorPlanImage })} keepPng fit="contain" />
              <button type="button" onClick={() => set({ units: form.units.filter((_, j) => j !== i) })} className="inline-flex items-center gap-2 py-2 text-muted hover:text-[#b3261e]"><Trash2 className="h-4 w-4" aria-hidden="true" /> Remove unit</button>
            </div>
          </fieldset>
        ))}
        <button type="button" onClick={() => set({ units: [...form.units, { name: `Unit ${String.fromCharCode(65 + form.units.length % 26)}`, size: '', bedrooms: 3, bathrooms: 3, balconies: 2, features: [], floorPlanImage: '' }] })} className="btn btn-outline text-bottle"><Plus className="h-5 w-5" aria-hidden="true" /> Add a unit</button>
      </FormSection>

      <FormSection title="Whole-floor plans" text="Optional. For example the typical floor showing every unit, or the ground floor with car parking. They show on the project page under the unit plans.">
        {plans.map((p, i) => (
          <fieldset key={i} className="rounded-xl bg-sky-light p-5">
            <legend className="sr-only">{p.title || `Whole-floor plan ${i + 1}`}</legend>
            <Field label="Name of the plan" hint="For example “Typical floor” or “Ground floor and car parking”."><input required maxLength={200} value={p.title} onChange={e => setPlan(i, { title: e.target.value })} className={inputClass} /></Field>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
              <ImageField label="Plan" value={p.image} onChange={image => setPlan(i, { image })} keepPng fit="contain" removable={false} />
              <button type="button" onClick={() => set({ buildingPlans: plans.filter((_, j) => j !== i) })} className="inline-flex items-center gap-2 py-2 text-muted hover:text-[#b3261e]"><Trash2 className="h-4 w-4" aria-hidden="true" /> Remove plan</button>
            </div>
          </fieldset>
        ))}
        <button type="button" onClick={() => set({ buildingPlans: [...plans, { title: '', image: '' }] })} className="btn btn-outline text-bottle"><Plus className="h-5 w-5" aria-hidden="true" /> Add a whole-floor plan</button>
      </FormSection>

      <FormSection title="In the building" text="Lift, generator, parking and so on.">
        {form.buildingAmenities.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {form.buildingAmenities.map(a => (
              <li key={a} className="inline-flex items-center gap-1 rounded-full bg-sky py-1 pl-4 pr-1.5">{a}
                <button type="button" aria-label={`Remove ${a}`} onClick={() => set({ buildingAmenities: form.buildingAmenities.filter(x => x !== a) })} className="rounded-full p-1 hover:bg-white"><X className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex max-w-md items-end gap-3">
          <Field label="Add a facility" className="flex-1"><input value={amenity} onChange={e => setAmenity(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addAmenity(); } }} className={inputClass} /></Field>
          <button type="button" onClick={addAmenity} disabled={!amenity.trim()} className="btn btn-outline text-bottle disabled:opacity-40">Add</button>
        </div>
      </FormSection>

      <SaveBar show={changed || !form.id} saving={saving} label={form.id ? 'Save project' : 'Add project'} onCancel={leave} cancelLabel="Cancel" />
    </form>
  );
};

const ProjectsAdmin: React.FC = () => {
  const { projects, gallery, deleteProject, reorderProjects } = useProjects();
  const { run, ask } = useAdmin();
  const [, setParams] = useSearchParams();
  const [editing, setEditing] = useState<Project | null>(null);

  if (editing) return <ProjectForm project={editing} onClose={() => { setEditing(null); window.scrollTo(0, 0); }} />;
  const edit = (p: Project) => { setEditing({ ...BLANK, ...p, price: p.price || '', logoUrl: p.logoUrl || '', units: p.units || [], buildingAmenities: p.buildingAmenities || [], buildingPlans: p.buildingPlans || [] }); window.scrollTo(0, 0); };

  const move = (i: number, by: number) => {
    const ids = projects.map(p => p.id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    run(() => reorderProjects(ids));
  };
  const remove = async (p: Project) => {
    const count = gallery.filter(g => g.projectId === p.id).length;
    if (await ask({ title: `Delete ${p.title}?`, text: `The project, its units and its floor plans will be removed from the website. This cannot be undone.${count ? ` Its ${count} gallery ${count === 1 ? 'photo stays' : 'photos stay'}, under “Not sorted”.` : ''}`, action: 'Delete project' })) {
      run(() => deleteProject(p.id), `${p.title} deleted`);
    }
  };

  return (
    <div>
      <PageTitle title="Projects" text="They appear on the website in this order.">
        <button type="button" onClick={() => edit(BLANK)} className="btn btn-primary"><Plus className="h-5 w-5" aria-hidden="true" /> Add a project</button>
      </PageTitle>
      {projects.length === 0 && <p className="text-lg text-muted">There are no projects yet. Add the first one to show it on the website.</p>}
      <ol className="divide-y divide-ink/15 border-y border-ink/15">
        {projects.map((p, i) => (
          <li key={p.id} className="grid grid-cols-[auto_5.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 py-5 sm:gap-x-6 md:grid-cols-[auto_5.5rem_minmax(0,1fr)_auto]">
            <div className="flex flex-col">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${p.title} up`} className="rounded p-1.5 text-muted hover:bg-sky hover:text-ink disabled:invisible"><ArrowUp className="h-5 w-5" /></button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === projects.length - 1} aria-label={`Move ${p.title} down`} className="rounded p-1.5 text-muted hover:bg-sky hover:text-ink disabled:invisible"><ArrowDown className="h-5 w-5" /></button>
            </div>
            <img src={p.imageUrl} alt="" className="h-28 w-[5.5rem] rounded-lg bg-sky object-cover" />
            <div>
              <h2 className="text-xl font-semibold leading-tight text-ink">{p.title}</h2>
              <p className="text-muted">{p.location}</p>
              <StatusTag status={p.status} />
            </div>
            <div className="col-span-3 flex flex-wrap items-center gap-1 md:col-span-1">
              <button type="button" onClick={() => edit(p)} className="btn btn-outline !px-5 !pb-1 !pt-1.5 text-bottle"><Pencil className="h-4 w-4" aria-hidden="true" /> Edit</button>
              <button type="button" onClick={() => setParams({ tab: 'gallery', category: `project:${p.id}` })} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-ink hover:bg-sky-light"><Images className="h-4 w-4" aria-hidden="true" /> Photos ({gallery.filter(g => g.projectId === p.id).length})</button>
              <button type="button" onClick={() => remove(p)} aria-label={`Delete ${p.title}`} className="rounded-lg p-2.5 text-muted hover:bg-sky-light hover:text-[#b3261e]"><Trash2 className="h-5 w-5" /></button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};

export default ProjectsAdmin;
