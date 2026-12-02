'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  IconeChevronG,
  IconeCloche,
  IconeLoupe,
} from '@/app/components/icones';
import Navigation from '@/app/components/Navigation';
import Notifications from '@/app/components/Notifications';
import Palette, { type ApercuTendance } from '@/app/components/Palette';
import Projecteur from '@/app/components/Projecteur';
import { useSuivies } from '@/lib/suivi';

/**
 * En-tête des maquettes : « Givaudan | Trend Intelligence », menu en pilule,
 * loupe (ouvre la palette de recherche, aussi au clavier : ⌘K, Ctrl K, /),
 * cloche (favoris), avatar.
 */
export default function Entete({
  tendances = [],
}: {
  tendances?: ApercuTendance[];
}) {
  const [recherche, setRecherche] = useState(false);
  const chemin = usePathname();
  const router = useRouter();
  const { ids } = useSuivies();
  const accueil = chemin === '/';

  // Retour : page précédente du site, sinon l'accueil
  function retour() {
    const interne =
      document.referrer.startsWith(window.location.origin) ||
      window.history.length > 1;
    if (interne) router.back();
    else router.push('/');
  }

  // Ferme la palette en changeant de page
  useEffect(() => setRecherche(false), [chemin]);
  // Ouvre la palette au clavier : ⌘K / Ctrl K partout, « / » hors d'un champ
  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      const champ = (e.target as HTMLElement | null)?.closest?.(
        'input, textarea, [contenteditable="true"]',
      );
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setRecherche((r) => !r);
      } else if (e.key === '/' && !champ) {
        e.preventDefault();
        setRecherche(true);
      }
    };
    window.addEventListener('keydown', clavier);
    return () => window.removeEventListener('keydown', clavier);
  }, []);

  return (
    <header className="absolute inset-x-0 top-0 z-40">
      <div className="mx-auto flex max-w-[1680px] items-center gap-3 px-4 py-4 sm:gap-6 sm:px-6 lg:px-12 lg:py-5">
        {!accueil && (
          <button
            type="button"
            onClick={retour}
            aria-label="Retour à la page précédente"
            className="group inline-flex h-11 items-center gap-2 rounded-full px-3 text-[15px] ring-1 ring-white/15 transition-colors verre-fonce hover:bg-white/15 sm:pr-4"
          >
            <IconeChevronG className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            <span className="hidden sm:inline">Retour</span>
          </button>
        )}
        <Link
          href="/"
          className="flex items-center gap-5 [text-shadow:0_1px_14px_rgb(0_0_0/0.7)]"
        >
          <span className="text-[22px] leading-none font-normal tracking-[0.01em] sm:text-[28px]">
            Givaudan
          </span>
          {/* Accueil épuré : seul « Givaudan » reste */}
          {!accueil && (
            <>
              <span className="hidden h-8 w-px bg-white/20 2xl:block" />
              <span className="hidden text-[17px] text-texte/90 2xl:block">
                Trend Intelligence
              </span>
            </>
          )}
        </Link>

        {/* Menu : en haut sur grand écran, en barre flottante en bas sur mobile */}
        <div className="hidden lg:absolute lg:left-1/2 lg:block lg:-translate-x-1/2">
          <Navigation />
        </div>
        <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center lg:hidden">
          <Navigation />
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-label="Rechercher une tendance pour un client"
            aria-expanded={recherche}
            onClick={() => setRecherche((r) => !r)}
            className="group flex h-11 items-center gap-2.5 rounded-full bg-[rgb(12_15_20/0.85)] px-3 text-texte/85 transition-colors hover:bg-white/10 hover:text-texte"
          >
            <IconeLoupe className="h-[22px] w-[22px]" />
            <kbd className="hidden rounded-md px-1.5 py-0.5 text-[13.5px] text-brume ring-1 ring-white/15 transition-colors group-hover:text-texte/80 xl:block">
              ⌘ K
            </kbd>
          </button>
          <Link
            href="/suivies"
            aria-label={`Mes tendances : ${ids.length}`}
            className="relative grid h-11 w-11 place-items-center rounded-full bg-[rgb(12_15_20/0.85)] text-texte/85 transition-colors hover:bg-white/10 hover:text-texte"
          >
            <IconeCloche className="h-[22px] w-[22px]" />
            {ids.length > 0 && (
              <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-lueur" />
            )}
          </Link>
          <span
            title="Camille, cheffe de produit (démo)"
            aria-label="Profil : Camille, cheffe de produit (démo)"
            className="grid h-11 w-11 place-items-center rounded-full bg-[rgb(40_44_50/0.9)] text-[15px] font-medium ring-1 ring-white/10"
          >
            CM
          </span>
        </div>
      </div>

      <Palette
        // Remonte la palette à chaque ouverture : champ et sélection remis à zéro
        key={String(recherche)}
        ouverte={recherche}
        fermer={() => setRecherche(false)}
        tendances={tendances}
      />
      <Notifications />
      <Projecteur />
    </header>
  );
}
