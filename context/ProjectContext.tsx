import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { Project, SiteSettings, GalleryCategory, GalleryItem, ContactMessage, ContactFormData } from '../types';
import { api } from '../lib/api';
import { newestFirst } from '../lib/gallery';

// We now fetch from our own API instead of Firebase/Dummy Data

export type PhotoFields = Partial<Pick<GalleryItem, 'caption' | 'projectId' | 'categoryId' | 'takenAt'>>;

interface ProjectContextType {
  projects: Project[];
  loading: boolean;
  error: string | null;
  addProject: (project: Project) => Promise<void>;
  updateProject: (project: Project) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  reorderProjects: (ids: string[]) => Promise<void>;
  getProject: (id: string) => Project | undefined;

  gallery: GalleryItem[];
  addToGallery: (item: PhotoFields & { url: string }) => Promise<void>;
  updatePhotos: (ids: string[], fields: PhotoFields) => Promise<void>;
  deletePhotos: (ids: string[]) => Promise<void>;
  categories: GalleryCategory[];
  addCategory: (name: string) => Promise<GalleryCategory>;
  renameCategory: (id: string, name: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  messages: ContactMessage[];
  loadMessages: () => Promise<void>;
  addMessage: (data: ContactFormData) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;
  markMessage: (id: string, read: boolean) => Promise<void>;

  settings: SiteSettings;
  updateSettings: (settings: SiteSettings) => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

// Default settings fallback
const DEFAULT_SETTINGS: SiteSettings = {
  contact: { phone: '01896-510990', email: 'info@uhudbuilders.com', address: 'House: 262/1, 1st floor. West dhanmondi. Road: 10A (New) 19(Old) Dhanmondi, Dhaka-1209.' },
  social: { facebook: '', twitter: '', instagram: '', linkedin: '' },
  content: { aboutUsShort: '', aboutUsFull: '', privacyPolicy: '', termsOfService: '' },
  headerLogo: '/logo.png',
  footerLogo: '/logo.png',
  homePage: { heroTitle: '', heroSubtitle: '', heroImage: '', showWhyChooseUs: true },
  analytics: {},
  seo: {}
};

// Saved settings can be missing whole groups, so fill each group in rather than replacing it.
const withDefaults = (saved: Partial<SiteSettings>): SiteSettings => ({
  ...DEFAULT_SETTINGS,
  ...saved,
  contact: { ...DEFAULT_SETTINGS.contact, ...saved.contact },
  social: { ...DEFAULT_SETTINGS.social, ...saved.social },
  content: { ...DEFAULT_SETTINGS.content, ...saved.content },
  homePage: { ...DEFAULT_SETTINGS.homePage, ...saved.homePage }
});

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [categories, setCategories] = useState<GalleryCategory[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, gallRes, setRes, catRes] = await Promise.all([
        fetch('/api/projects'),
        fetch('/api/gallery'),
        fetch('/api/settings'),
        fetch('/api/gallery-categories')
      ]);

      if (projRes.ok) setProjects(await projRes.json());
      if (gallRes.ok) setGallery(await gallRes.json());
      if (catRes.ok) setCategories(await catRes.json());
      if (setRes.ok) {
        const fetchedSettings = await setRes.json();
        setSettings(withDefaults(fetchedSettings));
      }
    } catch (err: any) {
      console.error("Error fetching data:", err);
      setError("Failed to load data from server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- Actions ---

  const addProject = async (project: Project) => {
    const created = await api<Project>('/projects', 'POST', project);
    setProjects(prev => [...prev, created]);
  };

  const updateProject = async (project: Project) => {
    const updated = await api<Project>(`/projects/${project.id}`, 'PUT', project);
    setProjects(prev => prev.map(p => p.id === project.id ? updated : p));
  };

  const deleteProject = async (id: string) => {
    await api(`/projects/${id}`, 'DELETE');
    setProjects(prev => prev.filter(p => p.id !== id));
    setGallery(prev => prev.map(g => g.projectId === id ? { ...g, projectId: null } : g));
  };

  const reorderProjects = async (ids: string[]) => {
    const before = projects;
    setProjects(ids.map((id, i) => ({ ...before.find(p => p.id === id)!, order: i + 1 })));
    try { await api('/projects/order', 'PUT', { ids }); } catch (err) { setProjects(before); throw err; }
  };

  const getProject = (id: string) => projects.find((p) => p.id === id);

  const addToGallery = async (item: PhotoFields & { url: string }) => {
    const added = await api<GalleryItem>('/gallery', 'POST', item);
    setGallery(prev => [added, ...prev].sort(newestFirst));
  };

  const updatePhotos = async (ids: string[], fields: PhotoFields) => {
    const saved = await api<PhotoFields>('/gallery', 'PUT', { ids, ...fields });
    setGallery(prev => prev.map(g => ids.includes(g.id) ? { ...g, ...saved } : g).sort(newestFirst));
  };

  const deletePhotos = async (ids: string[]) => {
    await api('/gallery', 'DELETE', { ids });
    setGallery(prev => prev.filter(g => !ids.includes(g.id)));
  };

  const addCategory = async (name: string) => {
    const added = await api<GalleryCategory>('/gallery-categories', 'POST', { name });
    setCategories(prev => [...prev, added]);
    return added;
  };

  const renameCategory = async (id: string, name: string) => {
    const saved = await api<GalleryCategory>(`/gallery-categories/${id}`, 'PUT', { name });
    setCategories(prev => prev.map(c => c.id === id ? saved : c));
  };

  const deleteCategory = async (id: string) => {
    await api(`/gallery-categories/${id}`, 'DELETE');
    setCategories(prev => prev.filter(c => c.id !== id));
  };

  // Only the admin page asks for these; the server refuses anyone who is not signed in.
  const loadMessages = useCallback(async () => {
    const res = await fetch('/api/messages');
    if (res.ok) setMessages(await res.json());
  }, []);

  const addMessage = async (data: ContactFormData) => {
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to send message');
    const newMsg = await res.json();
    setMessages(prev => [newMsg, ...prev]);
  };

  const deleteMessage = async (id: string) => {
    await api(`/messages/${id}`, 'DELETE');
    setMessages(prev => prev.filter(m => m.id !== id));
  };

  const markMessage = async (id: string, read: boolean) => {
    await api(`/messages/${id}`, 'PUT', { read });
    setMessages(prev => prev.map(m => m.id === id ? { ...m, read } : m));
  };

  const updateSettings = async (next: SiteSettings) => {
    setSettings(withDefaults(await api<SiteSettings>('/settings', 'POST', next)));
  };

  return (
    <ProjectContext.Provider value={{
      projects, loading, error, addProject, updateProject, deleteProject, reorderProjects, getProject,
      gallery, addToGallery, updatePhotos, deletePhotos,
      categories, addCategory, renameCategory, deleteCategory,
      messages, loadMessages, addMessage, deleteMessage, markMessage,
      settings, updateSettings
    }}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useProjects = () => {
  const context = useContext(ProjectContext);
  if (context === undefined) throw new Error('useProjects must be used within a ProjectProvider');
  return context;
};
