import React, { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { Project, SiteSettings, GalleryItem, ContactMessage, ContactFormData } from '../types';

// We now fetch from our own API instead of Firebase/Dummy Data

interface ProjectContextType {
  projects: Project[];
  loading: boolean;
  error: string | null;
  addProject: (project: Project) => Promise<void>;
  updateProject: (project: Project) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  reorderProjects: (id: string, direction: 'up' | 'down') => Promise<void>;
  getProject: (id: string) => Project | undefined;

  gallery: GalleryItem[];
  addToGallery: (item: GalleryItem) => Promise<void>;
  removeFromGallery: (id: string) => Promise<void>;

  messages: ContactMessage[];
  loadMessages: () => Promise<void>;
  addMessage: (data: ContactFormData) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;

  settings: SiteSettings;
  updateSettings: (settings: SiteSettings) => Promise<void>;
  seedDatabase: () => Promise<void>;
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
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [projRes, gallRes, setRes] = await Promise.all([
        fetch('/api/projects'),
        fetch('/api/gallery'),
        fetch('/api/settings')
      ]);

      if (projRes.ok) setProjects(await projRes.json());
      if (gallRes.ok) setGallery(await gallRes.json());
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

  // --- Actions (Optimistic UI could be added here) ---

  const addProject = async (project: Project) => {
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(project)
      });
      if (!res.ok) throw new Error("Failed to create");
      const newProj = await res.json();
      setProjects(prev => [...prev, newProj]);
    } catch (err) { throw err; }
  };

  const updateProject = async (project: Project) => {
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(project)
      });
      if (!res.ok) throw new Error("Failed to update");
      const updated = await res.json();
      setProjects(prev => prev.map(p => p.id === project.id ? updated : p));
    } catch (err) { console.error(err); throw err; }
  };

  const deleteProject = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to delete");
      }
      setProjects(prev => prev.filter(p => p.id !== id));
    } catch (err) { console.error(err); throw err; }
  };

  const reorderProjects = async (id: string, direction: 'up' | 'down') => {
    // Implement Reorder Logic if needed
  };

  const getProject = (id: string) => projects.find((p) => p.id === id);

  const addToGallery = async (item: GalleryItem) => {
    const res = await fetch('/api/gallery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
    const newItem = await res.json();
    setGallery(prev => [newItem, ...prev]);
  };

  const removeFromGallery = async (id: string) => { };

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

  const deleteMessage = async (id: string) => { };
  const updateSettings = async (next: SiteSettings) => {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next)
    });
    if (!res.ok) throw new Error('Failed to save settings');
    setSettings(withDefaults(await res.json()));
  };
  const seedDatabase = async () => { };

  return (
    <ProjectContext.Provider value={{
      projects, loading, error, addProject, updateProject, deleteProject, reorderProjects, getProject,
      gallery, addToGallery, removeFromGallery,
      messages, loadMessages, addMessage, deleteMessage,
      settings, updateSettings, seedDatabase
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