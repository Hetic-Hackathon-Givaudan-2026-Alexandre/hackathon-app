'use client';

import { useMemo, useState } from 'react';
import Illustration from '@/app/components/Illustration';
import Liseuse from '@/app/components/Liseuse';
import { IconeLien, IconeRepere } from '@/app/components/icones';
import {
  type Article,
  construireActu,
  type Rubrique,
  RUBRIQUES,
} from '@/lib/actu';
import { type Trend } from '@/lib/modele';
import { photo } from '@/lib/photos';

type Filtre = 'tout' | Rubrique;

/** Hauteurs variées, stables d'une visite à l'autre (effet Pinterest). */
const HAUTEURS = [
  'h-64 sm:h-72',
  'h-72 sm:h-96',
  'h-64 sm:h-80',
  'h-80 sm:h-[26rem]',
  'h-72 sm:h-80',
  'h-80 sm:h-[28rem]',
];
function hauteur(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return HAUTEURS[h % HAUTEURS.length];
}

/**
 * Le feed « Ce qui monte », en mur d'épingles : les tendances en hausse,
 * les associations proposées et les prochains marchés. Un clic ouvre
 * l'analyse complète.
 */
export default function FeedPins({
  trends,
  analyses,
  titre = true,
}: {
  trends: Trend[];
  analyses: Record<string, { recommandation: string; explication: string }>;
  titre?: boolean;
}) {
  const [filtre, setFiltre] = useState<Filtre>('tout');
  const [ouvert, setOuvert] = useState<Article | null>(null);
  const articles = useMemo(
    () => construireActu(trends, analyses),
    [trends, analyses],
  );
  const visibles = articles.filter(
    (a) => filtre === 'tout' || a.rubrique === filtre,
  );

  return (
    <section
      aria-labelledby="feed"
      className="relative mx-auto max-w-[1680px] px-4 pt-6 pb-14 sm:px-6 lg:px-16"
    >
      {titre && (
        <>
          <p className="pastille text-texte/90">Le feed</p>
          <h2
            id="feed"
            className="mt-4 text-[30px] leading-none sm:text-[40px]"
          >
            Ce qui <span className="accent">monte</span>
          </h2>
          <p className="mt-3 text-[16px] text-brume">
            Les insights du jour, ce qui monte, et les créations à imaginer.
          </p>
        </>
      )}

      <div
        role="group"
        aria-label="Filtrer le feed"
        className="rail sticky top-3 z-30 -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 py-2 sm:mx-0 sm:px-0"
      >
        {(['tout', ...Object.keys(RUBRIQUES)] as Filtre[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={filtre === id}
            onClick={() => setFiltre(id)}
            className={`shrink-0 rounded-full px-4 py-2 text-[14px] transition-colors ${
              filtre === id
                ? 'bg-white text-espace'
                : 'bg-[#0a1020]/85 text-texte/90 ring-1 ring-white/15 hover:bg-white/10'
            }`}
          >
            {id === 'tout' ? 'Tout' : RUBRIQUES[id]}
          </button>
        ))}
      </div>

      {/* Mur d'épingles : colonnes CSS, chaque carte garde sa hauteur */}
      <ul className="mt-5 columns-2 gap-3 sm:gap-4 md:columns-3 xl:columns-4 2xl:columns-5">
        {visibles.map((a, i) => (
          <li
            key={a.id}
            className="mb-3 break-inside-avoid monte sm:mb-4"
            style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}
          >
            <Epingle article={a} ouvrir={setOuvert} />
          </li>
        ))}
      </ul>

      {ouvert && <Liseuse article={ouvert} fermer={() => setOuvert(null)} />}
    </section>
  );
}

function Epingle({
  article: a,
  ouvrir,
}: {
  article: Article;
  ouvrir: (a: Article) => void;
}) {
  // Association : deux photos côte à côte
  if (a.rubrique === 'innovation' && a.partenaire)
    return (
      <button
        type="button"
        onClick={() => ouvrir(a)}
        className="carte-photo group block w-full overflow-hidden rounded-[1.4rem] bg-[#0b1222] text-left"
      >
        <span className="relative grid h-44 grid-cols-2 sm:h-52">
          {[a.trend, a.partenaire].map((t) => (
            <span key={t.id} className="relative overflow-hidden">
              <img
                src={photo(t.id) ?? ''}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
            </span>
          ))}
          <span className="absolute top-1/2 left-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-espace shadow-[0_0_24px_rgb(63_140_255/0.8)]">
            <IconeLien className="h-5 w-5" />
          </span>
          <span className="absolute top-2.5 left-2.5 pastille text-[12px] text-white">
            À associer
          </span>
        </span>
        <span className="block p-4">
          <span className="block text-[13px] text-lueur">
            {a.trend.nom} × {a.partenaire.nom}
          </span>
          <span className="mt-1 block text-[15px] leading-snug font-medium sm:text-[16px]">
            {a.chapo.split(' : ')[0]}
          </span>
          <span className="mt-1.5 line-clamp-2 block text-[13.5px] leading-snug text-texte/75">
            {a.chapo.split(' : ').slice(1).join(' : ')}
          </span>
        </span>
      </button>
    );

  // Depuis hier : épingle courte, vignette + mouvement du score
  if (a.rubrique === 'hier') {
    const baisse = a.chiffre?.startsWith('−');
    return (
      <button
        type="button"
        onClick={() => ouvrir(a)}
        className="verre carte-photo block w-full p-4 text-left"
      >
        <span className="flex items-center justify-between gap-2 text-[12.5px] text-brume">
          <span>Depuis hier</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[13px] tabular-nums ${baisse ? 'bg-alerte/15 text-alerte' : 'bg-lueur/15 text-lueur'}`}
          >
            {a.chiffre}
          </span>
        </span>
        <span className="mt-3 flex items-center gap-3">
          <Illustration
            id={a.trend.id}
            nom={a.trend.nom}
            className="h-11 w-11 rounded-full!"
          />
          <span className="min-w-0 text-[15px] leading-snug font-medium">
            {a.titre}
          </span>
        </span>
        <span className="mt-2 block text-[13px] leading-snug text-brume">
          {a.chapo}
        </span>
      </button>
    );
  }

  // Prochain marché : épingle texte, sur fond bleu
  if (a.rubrique === 'marches')
    return (
      <button
        type="button"
        onClick={() => ouvrir(a)}
        className="carte-bleue carte-photo block w-full rounded-[1.4rem] p-5 text-left"
      >
        <span className="flex items-center gap-2 text-[13px] text-white/80">
          <IconeRepere className="h-4 w-4" /> Prochain marché
        </span>
        <span className="mt-3 block text-[36px] leading-none font-light tabular-nums sm:text-[44px]">
          {a.chiffre}
        </span>
        <span className="mt-3 block text-[15px] leading-snug font-medium sm:text-[17px]">
          {a.titre}
        </span>
        <span className="mt-2 line-clamp-3 block text-[13.5px] leading-snug text-white/75">
          {a.chapo}
        </span>
      </button>
    );

  // Tendance qui monte : grande photo, chiffre, analyse en une ligne
  return (
    <button
      type="button"
      onClick={() => ouvrir(a)}
      className={`carte-photo group relative block w-full overflow-hidden rounded-[1.4rem] text-left ${hauteur(a.id)}`}
    >
      <img
        src={photo(a.trend.id) ?? ''}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
      />
      <span className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-[#03060d]" />
      {a.chiffre && (
        <span className="absolute top-2.5 right-2.5 rounded-full bg-[#03060d]/75 px-3 py-1 text-[14px] text-lueur tabular-nums">
          {a.chiffre}
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 p-4">
        <span className="block text-[17px] leading-tight font-medium text-white sm:text-[20px]">
          {a.trend.nom}
        </span>
        <span className="mt-1 line-clamp-2 hidden text-[13px] leading-snug text-white/75 sm:block">
          {a.chapo}
        </span>
        {a.partenaire && (
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[12px] text-white">
            <IconeLien className="h-3.5 w-3.5" /> + {a.partenaire.nom}
          </span>
        )}
      </span>
    </button>
  );
}
