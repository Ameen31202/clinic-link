import { useEffect } from 'react';

interface MetaConfig {
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogUrl?: string;
  ogType?: string;
  twitterCard?: string;
  canonicalUrl?: string;
  jsonLd?: Record<string, unknown>;
}

export function useDocumentMeta(config: MetaConfig) {
  useEffect(() => {
    // Set document title
    document.title = config.title;

    // Helper to set or create meta tag
    const setMeta = (property: string, content: string, isName = false) => {
      const attr = isName ? 'name' : 'property';
      let tag = document.querySelector(`meta[${attr}="${property}"]`) as HTMLMetaElement | null;
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, property);
        document.head.appendChild(tag);
      }
      tag.content = content;
    };

    // Standard meta
    setMeta('description', config.description, true);

    // Open Graph
    setMeta('og:title', config.ogTitle || config.title);
    setMeta('og:description', config.ogDescription || config.description);
    setMeta('og:type', config.ogType || 'website');
    if (config.ogImage) setMeta('og:image', config.ogImage);
    if (config.ogUrl) setMeta('og:url', config.ogUrl);

    // Twitter Card
    setMeta('twitter:card', config.twitterCard || 'summary_large_image', true);
    setMeta('twitter:title', config.ogTitle || config.title, true);
    setMeta('twitter:description', config.ogDescription || config.description, true);
    if (config.ogImage) setMeta('twitter:image', config.ogImage, true);

    // Canonical URL
    if (config.canonicalUrl) {
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = config.canonicalUrl;
    }

    // JSON-LD Structured Data
    let scriptTag: HTMLScriptElement | null = null;
    if (config.jsonLd) {
      scriptTag = document.createElement('script');
      scriptTag.type = 'application/ld+json';
      scriptTag.textContent = JSON.stringify(config.jsonLd);
      document.head.appendChild(scriptTag);
    }

    // Cleanup
    return () => {
      if (scriptTag && document.head.contains(scriptTag)) {
        document.head.removeChild(scriptTag);
      }
    };
  }, [config.title, config.description, config.ogTitle, config.ogDescription, config.ogImage, config.ogUrl, config.ogType, config.twitterCard, config.canonicalUrl, config.jsonLd]);
}
