import { useEffect, useRef, useState } from 'react';

export default function EditorialCursor() {
  const cursorRef = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState('');
  const [active, setActive] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return undefined;

    setEnabled(true);

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let rafId = 0;

    const tick = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;

      if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
        currentX = targetX;
        currentY = targetY;
        if (cursorRef.current) {
          cursorRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
        }
        rafId = 0;
        return;
      }

      currentX += dx * 0.25;
      currentY += dy * 0.25;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleMove = (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (currentX === -100 && currentY === -100) {
        currentX = targetX;
        currentY = targetY;
      }
      setVisible(true);
      scheduleTick();

      const interactive = event.target?.closest?.(
        'a, button, [data-cursor], input, select, textarea'
      );
      if (interactive) {
        setActive(true);
        setLabel(interactive.getAttribute('data-cursor') || '');
      } else {
        setActive(false);
        setLabel('');
      }
    };

    const handleLeave = () => {
      setVisible(false);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={`editorial-cursor ${visible ? 'editorial-cursor--visible' : ''} ${
        active ? 'editorial-cursor--active' : ''
      }`.trim()}
    >
      {label && <span className="editorial-cursor__label">{label}</span>}
    </div>
  );
}
