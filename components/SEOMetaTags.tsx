import React, { useEffect } from 'react';
import { useProjects } from '../context/ProjectContext';

const SEOMetaTags: React.FC = () => {
    const { settings } = useProjects();

    useEffect(() => {
        if (!settings?.seo) return;

        // Each page sets its own title and description (lib/meta.ts). Only the icon is shared.
        // Update favicon
        const faviconUrl = settings.seo.favicon;
        if (faviconUrl) {
            let link = document.querySelector('link[rel="icon"]') as HTMLLinkElement;
            if (!link) {
                link = document.createElement('link');
                link.setAttribute('rel', 'icon');
                document.head.appendChild(link);
            }
            link.href = faviconUrl;
        }

    }, [settings?.seo]);

    return null; // Renderless component
};

export default SEOMetaTags;
