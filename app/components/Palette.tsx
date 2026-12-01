'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import Illustration from '@/app/components/Illustration';
import {
  IconeFleche,
  IconeGlobe,
  IconeLoupe,
  IconeSignet,
} from '@/app/components/icones';
import { etat, ETATS, METIERS, type Metier } from '@/lib/modele';

/** Ce dont la palette a besoin pour chaque tendance (léger, envoyé au client). */
export interface ApercuTendance {
  id: string;
  nom: string;
  metier: Metier;
  score: number;
  categories: string[];
}

interface Choix {
  cle: string;
  titre: string;
  detail: string;
  aller: string;
  tendance?: ApercuTendance;
  icone?: React.ReactNode;
}

const sansAccents = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Pertinence : début du nom > dans le nom > catégorie > lettres dans l'ordre. */
function pertinence(t: ApercuTendance, q: string) {
  const nom = sansAccents(t.nom);
  if (nom.startsWith(q)) return 4;
  if (nom.includes(q)) return 3;
  if (t.categories.some((c) => sansAccents(c).includes(q))) return 2;
  let i = 0;
  for (const c of nom) if (c === q[i]) i += 1;
  return i === q.length ? 1 : 0;
}

/**
 * Palette de recherche (⌘K / Ctrl K, ou « / ») : on tape quelques lettres,
 * on navigue aux flèches, Entrée ouvre. Pour aller vite pendant un appel client.
 */
export default function Palette({
  ouverte,
  fermer,
  tendances,
}: {
  ouverte: boolean;
  fermer: () => void;
  tendances: ApercuTendance[];
}) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [actif, setActif] = useState(0);
  const champ = useRef<HTMLInputElement>(null);
  const liste = useRef<HTMLUListElement>(null);

  const choix = useMemo<Choix[]>(() => {
    const n = sansAccents(q.trim());
    const trouvees = n
      ? tendances
          .map((t) => ({ t, p: pertinence(t, n) }))
          .filter((x) => x.p > 0)
          .sort((a, b) => b.p - a.p || b.t.score - a.t.score)
          .map((x) => x.t)
      : [...tendances].sort((a, b) => b.score - a.score);
    const lignes: Choix[] = trouvees.slice(0, 6).map((t) => ({
      cle: t.id,
      titre: t.nom,
      detail: `${METIERS[t.metier]} · score ${t.score} · ${ETATS[etat(t.score)].toLowerCase()}`,
      aller: `/tendance/${t.id}`,
      tendance: t,
    }));
    if (q.trim())
      lignes.push({
        cle: 'client',
        titre: `Répondre au client : « ${q.trim()} »`,
        detail: 'Recherche en langage courant',
        aller: `/recherche?q=${encodeURIComponent(q.trim())}`,
        icone: <IconeLoupe className="h-[18px] w-[18px]" />,
      });
    lignes.push(
      {
        cle: 'favoris',
        titre: 'Mes tendances',
        detail: 'Tendances surveillées',
        aller: '/suivies',
        icone: <IconeSignet className="h-[18px] w-[18px]" />,
      },
      {
        cle: 'globe',
        titre: 'Explorer le globe',
        detail: 'Accueil',
        aller: '/',
        icone: <IconeGlobe className="h-[18px] w-[18px]" />,
      },
    );
    return lignes;
  }, [q, tendances]);

  useEffect(() => {
    if (!ouverte) return;
    champ.current?.focus();
  }, [ouverte]);

  // Garde la ligne active visible quand on descend aux flèches
  useEffect(() => {
    liste.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [actif]);

  if (!ouverte) return null;

  const ouvrir = (c: Choix | undefined) => {
    if (!c) return;
    fermer();
    setQ('');
    router.push(c.aller);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-espace/60 px-4 pt-[14vh] backdrop-blur-sm fondu"
      onMouseDown={(e) => e.target === e.currentTarget && fermer()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Rechercher une tendance"
        className="w-full max-w-[620px] overflow-hidden verre palette"
      >
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-5">
          <IconeLoupe className="h-5 w-5 shrink-0 text-brume" />
          <input
            ref={champ}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActif(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActif((a) => Math.min(choix.length - 1, a + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActif((a) => Math.max(0, a - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                ouvrir(choix[actif]);
              } else if (e.key === 'Escape') fermer();
            }}
            placeholder="Une tendance, un ingrédient, une demande client…"
            aria-label="Rechercher"
            role="combobox"
            style={{ outline: 'none' }}
            aria-expanded="true"
            aria-controls="palette-liste"
            className="h-16 w-full bg-transparent text-[17px] outline-none placeholder:text-brume focus-visible:outline-none"
          />
          <kbd className="rounded-md px-1.5 py-0.5 text-[13.5px] text-brume ring-1 ring-white/15">
            Échap
          </kbd>
        </div>
        <ul
          ref={liste}
          id="palette-liste"
          role="listbox"
          className="max-h-[52vh] overflow-y-auto p-2 defile"
        >
          {choix.map((c, i) => (
            <li
              key={c.cle}
              role="option"
              aria-selected={i === actif}
              onMouseEnter={() => setActif(i)}
              onClick={() => ouvrir(c)}
              className={`flex cursor-pointer items-center gap-3.5 rounded-xl px-3 py-2.5 transition-colors ${
                i === actif ? 'bg-white/[0.08]' : ''
              }`}
            >
              {c.tendance ? (
                <Illustration
                  id={c.tendance.id}
                  nom={c.tendance.nom}
                  className="h-10 w-10"
                />
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-texte/80 ring-1 ring-white/10">
                  {c.icone}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px]">{c.titre}</span>
                <span className="block truncate text-[13.5px] text-brume">
                  {c.detail}
                </span>
              </span>
              <IconeFleche
                className={`h-4 w-4 shrink-0 text-brume transition-opacity ${i === actif ? 'opacity-100' : 'opacity-0'}`}
              />
            </li>
          ))}
        </ul>
        <p className="flex gap-4 border-t border-white/[0.07] px-5 py-2.5 text-[13.5px] text-brume">
          <span>↑ ↓ pour naviguer</span>
          <span>Entrée pour ouvrir</span>
          <span className="ml-auto">⌘ K ou / pour rouvrir</span>
        </p>
      </div>
    </div>
  );
}
