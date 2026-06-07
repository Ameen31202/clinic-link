import { Link } from 'react-router-dom';
import { ChevronLeft, Home } from 'lucide-react';
import { useEffect } from 'react';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export default function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
  // Inject JSON-LD structured data for BreadcrumbList
  useEffect(() => {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.label,
        ...(item.href ? { item: `https://cliniclink.app${item.href}` } : {}),
      })),
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-breadcrumb', 'true');
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);

    return () => {
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, [items]);

  return (
    <nav aria-label="Breadcrumb" className={`flex items-center gap-1.5 text-sm ${className}`} dir="rtl">
      <ol className="flex items-center gap-1.5 flex-wrap">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={index} className="flex items-center gap-1.5">
              {index > 0 && (
                <ChevronLeft className="size-3.5 text-muted-foreground/60 shrink-0" />
              )}
              {isLast || !item.href ? (
                <span className={`flex items-center gap-1.5 ${isLast ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
                  {index === 0 && <Home className="size-3.5" />}
                  <span className="text-xs sm:text-sm">{item.label}</span>
                </span>
              ) : (
                <Link
                  to={item.href}
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-primary transition-colors"
                >
                  {index === 0 && <Home className="size-3.5" />}
                  <span className="text-xs sm:text-sm">{item.label}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
