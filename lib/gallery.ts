import { GalleryCategory, GalleryItem, Project } from '../types';

/** A photo lives in one project or one category, written as "project:<id>" or "category:<id>". */
export type Place = string;

export const placeOf = (p: GalleryItem): Place =>
  p.projectId ? `project:${p.projectId}` : p.categoryId ? `category:${p.categoryId}` : '';

export const placeFields = (place: Place) => {
  const [kind, id] = [place.slice(0, place.indexOf(':')), place.slice(place.indexOf(':') + 1)];
  return kind === 'project' ? { projectId: id } : { categoryId: id };
};

export const placeName = (place: Place, projects: Project[], categories: GalleryCategory[]) => {
  const { projectId, categoryId } = placeFields(place) as { projectId?: string; categoryId?: string };
  return projects.find(p => p.id === projectId)?.title || categories.find(c => c.id === categoryId)?.name || '';
};

/** The day a photo was taken, or the day it was added when nobody said. */
export const photoDay = (p: GalleryItem) => p.takenAt || (p.createdAt || '').slice(0, 10);

const format = (day: string, options: Intl.DateTimeFormatOptions) =>
  day ? new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' }) : '';

export const longDate = (day: string) => format(day, { day: 'numeric', month: 'long', year: 'numeric' });

export interface Month { key: string; month: string; year: string; photos: GalleryItem[] }

export const newestFirst = (a: GalleryItem, b: GalleryItem) =>
  photoDay(b).localeCompare(photoDay(a)) || (b.createdAt || '').localeCompare(a.createdAt || '');

/** Splits photos into months, newest month first. */
export const byMonth = (photos: GalleryItem[]): Month[] => {
  const months = new Map<string, Month>();
  for (const photo of [...photos].sort(newestFirst)) {
    const day = photoDay(photo), key = day.slice(0, 7);
    if (!months.has(key)) months.set(key, { key, month: format(day, { month: 'long' }), year: format(day, { year: 'numeric' }), photos: [] });
    months.get(key)!.photos.push(photo);
  }
  return [...months.values()];
};

export const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
