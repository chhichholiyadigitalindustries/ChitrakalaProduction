import { useEffect, useRef, useState } from 'react';
import { useSiteContent } from '../../context/SiteContentContext.jsx';

const VARIANT_CLASS = {
  up: '',
  fade: 'reveal--fade',
  soft: 'reveal--soft',
  clip: 'reveal--clip',
};

export default function Reveal({
  children,
  className = '',
  delay = 0,
  variant = 'up',
}) {
  const ref = useRef(null);
  const { cms } = useSiteContent();
  const animEnabled = cms?.animations?.enabled !== false;
  const [visible, setVisible] = useState(!animEnabled);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (
      !animEnabled ||
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      el.getBoundingClientRect().top < window.innerHeight + 80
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
      { threshold: 0.01, rootMargin: '120px 0px 120px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [animEnabled]);

  const variantClass = VARIANT_CLASS[variant] || '';

  return (
    <div
      ref={ref}
      className={`reveal ${variantClass} ${visible ? 'is-visible' : ''} ${className}`.trim()}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
