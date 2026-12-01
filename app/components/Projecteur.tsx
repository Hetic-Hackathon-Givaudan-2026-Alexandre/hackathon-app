'use client';

import { useEffect } from 'react';

/**
 * Effet « projecteur » : un léger halo suit le pointeur sur les panneaux et
 * les tuiles (variables CSS --mx / --my, lues dans globals.css). Un seul
 * écouteur pour toute la page, rien ne se passe au toucher.
 */
export default function Projecteur() {
  useEffect(() => {
    if (window.matchMedia('(hover: none)').matches) return;
    let image = 0;
    const bouger = (e: PointerEvent) => {
      cancelAnimationFrame(image);
      image = requestAnimationFrame(() => {
        const cible = (e.target as Element | null)?.closest?.(
          '.tuile, .projecteur',
        ) as HTMLElement | null;
        if (!cible) return;
        const r = cible.getBoundingClientRect();
        cible.style.setProperty('--mx', `${e.clientX - r.left}px`);
        cible.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    };
    document.addEventListener('pointermove', bouger, { passive: true });
    return () => {
      document.removeEventListener('pointermove', bouger);
      cancelAnimationFrame(image);
    };
  }, []);
  return null;
}
