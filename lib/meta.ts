import { useEffect } from 'react';

const setTag = (selector: string, attr: string, name: string, content: string) => {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, name);
    document.head.appendChild(tag);
  }
  tag.content = content;
};

/** Gives each page its own title, description, share preview and (optionally) structured data for search engines. */
export const usePageMeta = (title: string, description: string, options: { image?: string; schema?: object } = {}) => {
  const schema = options.schema ? JSON.stringify(options.schema).replace(/</g, '\\u003c') : '';
  useEffect(() => {
    document.title = title;
    setTag('meta[name="description"]', 'name', 'description', description);
    setTag('meta[property="og:title"]', 'property', 'og:title', title);
    setTag('meta[property="og:description"]', 'property', 'og:description', description);
    if (options.image) setTag('meta[property="og:image"]', 'property', 'og:image', new URL(options.image, location.origin).href);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = location.origin + location.pathname;

    if (!schema) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = schema;
    document.head.appendChild(script);
    return () => script.remove();
  }, [title, description, options.image, schema]);
};
