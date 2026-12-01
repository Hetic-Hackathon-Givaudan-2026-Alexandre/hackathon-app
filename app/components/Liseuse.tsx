'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import Illustration from '@/app/components/Illustration';
import { IconeFleche, IconeLien } from '@/app/components/icones';
import MonAvis from '@/app/components/MonAvis';
import { type Article, ilYa, RUBRIQUES } from '@/lib/actu';
import { photo } from '@/lib/photos';

function Meta({ a }: { a: Article }) {
  return (
    <p className="text-[13px] text-brume">
      {a.signature} · il y a {ilYa(a.minutes)} · {a.lecture} min
    </p>
  );
}

/** Liseuse plein écran : l'article complet, puis « Et vous ? ». */
export default function Liseuse({
  article: a,
  fermer,
}: {
  article: Article;
  fermer: () => void;
}) {
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && fermer();
    window.addEventListener('keydown', echap);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', echap);
      document.body.style.overflow = '';
    };
  }, [fermer]);

  return (
    <div
      className="fixed inset-0 z-[70] overflow-y-auto bg-espace/80 px-3 py-6 backdrop-blur-sm fondu sm:px-6 sm:py-12"
      onMouseDown={(e) => e.target === e.currentTarget && fermer()}
    >
      <article
        role="dialog"
        aria-modal="true"
        aria-label={a.titre}
        className="verre mx-auto max-w-[760px] overflow-hidden palette"
      >
        <div className="relative h-64 sm:h-80">
          <img
            src={photo(a.trend.id) ?? ''}
            alt=""
            className="h-full w-full object-cover"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-[#0e1628] to-transparent" />
          <button
            type="button"
            onClick={fermer}
            aria-label="Fermer l’article"
            className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-[#03060d]/70 text-[20px] text-white"
          >
            ×
          </button>
        </div>
        <div className="px-6 pb-8 sm:px-12 sm:pb-12">
          <p className="-mt-2 pastille text-[13px] text-white">
            {RUBRIQUES[a.rubrique]}
          </p>
          <h2 className="mt-4 text-[30px] leading-[1.1] font-medium tracking-[-0.03em] text-balance sm:text-[40px]">
            {a.titre}
          </h2>
          <div className="mt-3">
            <Meta a={a} />
          </div>
          <p className="mt-6 text-[19px] leading-relaxed text-white">
            {a.chapo}
          </p>
          {a.paragraphes.map((p) => (
            <p
              key={p}
              className="mt-4 text-[16.5px] leading-[1.75] text-texte/85"
            >
              {p}
            </p>
          ))}

          {a.partenaire && (
            <Link
              href={`/tendance/${a.partenaire.id}`}
              className="mt-6 flex items-center gap-3 rounded-2xl p-3 tuile"
            >
              <Illustration
                id={a.trend.id}
                nom={a.trend.nom}
                className="h-11 w-11"
              />
              <IconeLien className="h-4 w-4 text-lueur" />
              <Illustration
                id={a.partenaire.id}
                nom={a.partenaire.nom}
                className="h-11 w-11"
              />
              <span className="min-w-0 flex-1 truncate text-[15px]">
                Voir {a.partenaire.nom}
              </span>
              <IconeFleche className="h-4 w-4 text-brume" />
            </Link>
          )}

          {/* L'avis de la lectrice, pas celui d'une IA */}
          <div className="mt-8 rounded-2xl p-5 tuile">
            <p className="text-[13px] text-brume">Mon avis sur {a.trend.nom}</p>
            <div className="mt-2">
              <MonAvis trendId={a.trend.id} nom={a.trend.nom} />
            </div>
          </div>

          <Link
            href={`/tendance/${a.trend.id}`}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-[15px] text-espace"
          >
            Ouvrir la fiche {a.trend.nom}
            <IconeFleche className="h-4 w-4" />
          </Link>
        </div>
      </article>
    </div>
  );
}
