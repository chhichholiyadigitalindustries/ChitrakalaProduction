import { useEffect, useRef, useState } from 'react';
import { MonogramCP } from './BrandMark';

export default function EditorialDivider({ compact = false }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`editorial-divider ${compact ? 'editorial-divider--compact' : ''} ${
        visible ? 'is-visible' : ''
      }`.trim()}
      aria-hidden="true"
    >
      <span className="editorial-divider__line" />
      <MonogramCP size={24} className="editorial-divider__mark" />
      <span className="editorial-divider__line" />
    </div>
  );
}
