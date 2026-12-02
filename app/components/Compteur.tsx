'use client';

import { useEffect, useRef } from 'react';

/**
 * Affiche un chiffre (« 139,1 M », « +48 % », « 60 ») qui défile de 0 à sa
 * valeur quand il entre à l'écran. Le texte final est rendu dès le serveur :
 * sans JavaScript ou avec « réduire les animations », rien ne bouge.
 */
export default function Compteur({
  texte,
  duree = 1100,
}: {
  texte: string;
  duree?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    // Le nombre n'avale pas l'espace avant l'unité (« 893 K »)
    const m = texte.match(/^(\D*?)(\d(?:[\d\s\u202f]*\d)?(?:,\d+)?)(.*)$/);
    if (!el || !m) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const [, avant, nombre, apres] = m;
    const decimales = nombre.split(',')[1]?.length ?? 0;
    const cible = Number(nombre.replace(/[\s\u202f]/g, '').replace(',', '.'));
    const format = (v: number) =>
      avant +
      v.toLocaleString('fr-FR', {
        minimumFractionDigits: decimales,
        maximumFractionDigits: decimales,
      }) +
      apres;

    let image = 0;
    const lancer = () => {
      const debut = performance.now();
      const pas = (t: number) => {
        const p = Math.min(1, (t - debut) / duree);
        const e = 1 - (1 - p) ** 3; // ralentit à l'arrivée
        el.textContent = format(cible * e);
        if (p < 1) image = requestAnimationFrame(pas);
        else el.textContent = texte;
      };
      image = requestAnimationFrame(pas);
    };
    const obs = new IntersectionObserver(([entree]) => {
      if (!entree.isIntersecting) return;
      obs.disconnect();
      lancer();
    });
    obs.observe(el);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(image);
    };
  }, [texte, duree]);

  return (
    <span ref={ref} className="tabular-nums">
      {texte}
    </span>
  );
}
