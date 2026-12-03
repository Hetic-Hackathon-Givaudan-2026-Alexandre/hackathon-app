'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Etoile, Fleche, PastilleDecision } from '@/app/components/Decision';
import Illustration from '@/app/components/Illustration';
import Liseuse from '@/app/components/Liseuse';
import {
  type Article,
  construireActu,
  type Rubrique,
  RUBRIQUES,
} from '@/lib/actu';
import { type Trend } from '@/lib/modele';
import { photo } from '@/lib/photos';

type Filtre = 'tout' | Rubrique;
type Avis = Record<string, { recommandation: string; explication: string }>;

/**
 * Le feed « Ce qui monte » : les tendances en hausse, les accords proposés
 * et les prochains marchés, en cartes de même taille. La photo ouvre
 * l'analyse ; « Voir la fiche » et l'étoile sont les deux actions.
 */
export default function FeedPins({
  trends,
  analyses,
  titre = true,
}: {
  trends: Trend[];
  analyses: Avis;
  titre?: boolean;
}) {
  const [filtre, setFiltre] = useState<Filtre>('tout');
  const [ouvert, setOuvert] = useState<Article | null>(null);
  const articles = useMemo(
    () => construireActu(trends, analyses),
    [trends, analyses],
  );
  // « Tout » : une carte par tendance (en hausse ou à suivre) ; les autres
  // cartes (depuis hier, accords, marchés) restent dans leur filtre
  const visibles = articles.filter((a) =>
    filtre === 'tout'
      ? a.rubrique === 'envol' || a.rubrique === 'suivre'
      : a.rubrique === filtre,
  );

  return (
    <section
      aria-labelledby="feed"
      className="ti-feed relative mx-auto max-w-[1680px] px-4 pt-10 pb-14 sm:px-6 lg:px-16"
    >
      {titre && (
        <h2
          id="feed"
          className="scroll-mt-24 text-[30px] leading-none sm:text-[40px]"
        >
          Ce qui <span className="accent">monte</span>
        </h2>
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

      <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visibles.map((a, i) => (
          <li
            key={a.id}
            className="monte"
            style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}
          >
            <CarteFeed
              article={a}
              ouvrir={setOuvert}
              recommandation={analyses[a.trend.id]?.recommandation}
            />
          </li>
        ))}
      </ul>

      {ouvert && <Liseuse article={ouvert} fermer={() => setOuvert(null)} />}
    </section>
  );
}

function Photo({ t, className }: { t: Trend; className: string }) {
  const src = photo(t.id);
  return src ? (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      className={className}
    />
  ) : (
    <Illustration
      id={t.id}
      nom={t.nom}
      className={`${className} rounded-none!`}
    />
  );
}

/** Carte du feed : même taille pour une tendance, un accord ou un marché. */
function CarteFeed({
  article: a,
  ouvrir,
  recommandation,
}: {
  article: Article;
  ouvrir: (a: Article) => void;
  recommandation?: string;
}) {
  const accord = a.rubrique === 'innovation' && a.partenaire;
  const marche = a.rubrique === 'marches';
  const hier = a.rubrique === 'hier';
  const suivre = a.rubrique === 'suivre';
  const baisse = a.chiffre?.startsWith('−');
  const etiquette = accord
    ? 'Accord'
    : marche
      ? 'Prochain marché'
      : hier
        ? a.chiffre === 'Nouveau'
          ? 'Nouvelle'
          : 'Depuis hier'
        : suivre
          ? 'À suivre'
          : 'En hausse';
  const titre = accord
    ? a.chapo.split(' : ')[0]
    : hier || marche
      ? a.titre
      : a.trend.nom;
  const texte =
    accord && a.partenaire ? `${a.trend.nom} × ${a.partenaire.nom}` : a.chapo;
  return (
    <article
      className={`ti-carte group flex h-full flex-col overflow-hidden rounded-2xl ring-1 transition-colors ${accord ? 'ti-accord ring-[#5accff]/30 hover:ring-[#5accff]/60' : 'bg-[#0b1222] ring-white/10 hover:ring-white/25'}`}
    >
      <button
        type="button"
        onClick={() => ouvrir(a)}
        aria-label={`Lire l’analyse : ${titre}`}
        className="block text-left"
      >
        {accord && a.partenaire ? (
          <span className="relative flex h-40 items-center justify-center">
            <span className="relative block h-24 w-24 overflow-hidden rounded-full ring-4 ring-[#0b1424]">
              <Photo t={a.trend} className="h-full w-full object-cover" />
            </span>
            <span className="relative -ml-6 block h-24 w-24 overflow-hidden rounded-full ring-4 ring-[#0b1424]">
              <Photo t={a.partenaire} className="h-full w-full object-cover" />
            </span>
            <span className="absolute top-1/2 left-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[17px] text-espace">
              +
            </span>
            <span className="absolute top-3 left-3 rounded-full bg-[#5accff] px-2.5 py-1 text-[12px] font-medium text-espace">
              Accord à proposer
            </span>
          </span>
        ) : (
          <span className="relative block h-40 overflow-hidden">
            <Photo
              t={a.trend}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-[#0b1222]" />
            <span
              className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-[12px] font-medium ${marche ? 'bg-[#3f8cff] text-white' : 'bg-[#03060d]/80 text-texte'}`}
            >
              {etiquette}
            </span>
            {a.chiffre && (
              <span
                className={`absolute top-3 right-3 rounded-full bg-[#03060d]/80 px-2.5 py-1 text-[12.5px] tabular-nums ${baisse ? 'text-alerte' : 'text-lueur'}`}
              >
                {a.chiffre}
              </span>
            )}
          </span>
        )}
        <span className="block px-4 pt-3">
          <span className="block text-[16px] leading-snug font-medium">
            {titre}
          </span>
          <span className="mt-2 block">
            <PastilleDecision trend={a.trend} recommandation={recommandation} />
          </span>
          <span className="mt-2 line-clamp-2 block text-[13.5px] leading-snug text-texte/70">
            {texte}
          </span>
        </span>
      </button>
      <div className="mt-auto flex items-center gap-2 px-4 pt-6 pb-4">
        <Link
          href={`/tendance/${a.trend.id}`}
          className="group inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 text-[13.5px] font-medium text-espace"
        >
          {accord ? 'Voir l’accord' : 'Voir la fiche'}
          <Fleche />
        </Link>
        <span className="ml-auto">
          <Etoile id={a.trend.id} />
        </span>
      </div>
    </article>
  );
}
