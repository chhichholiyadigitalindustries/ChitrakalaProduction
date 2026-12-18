import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  const [instant, setInstant] = useState(!animEnabled);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || visible) return undefined;

    if (
      !animEnabled ||
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      el.getBoundingClientRect().top < window.innerHeight + 120
    ) {
      setInstant(true);
      setVisible(true);
    }
    return undefined;
  }, [animEnabled, visible]);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return undefined;

    const checkVisible = () => {
      if (!ref.current) return false;
      const rect = ref.current.getBoundingClientRect();
      if (rect.top < window.innerHeight + 140) {
        setVisible(true);
        return true;
      }
      return false;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '140px 0px 140px 0px' }
    );

    observer.observe(el);

    // Failsafe check after layout/scroll settles so rapid navigation never traps elements at opacity: 0.
    const settleTimer = window.setTimeout(checkVisible, 260);
    const onScrollOrResize = () => {
      if (checkVisible()) {
        observer.disconnect();
        window.removeEventListener('scroll', onScrollOrResize);
        window.removeEventListener('resize', onScrollOrResize);
      }
    };
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      window.clearTimeout(settleTimer);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      observer.disconnect();
    };
  }, [animEnabled, visible]);

  const variantClass = VARIANT_CLASS[variant] || '';

  return (
    <div
      ref={ref}
      className={`reveal ${variantClass} ${visible ? 'is-visible' : ''} ${instant ? 'reveal--instant' : ''} ${className}`.trim()}
      style={!instant && delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
