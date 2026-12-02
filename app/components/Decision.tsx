'use client';

import { useState } from 'react';
import { IconeFleche } from '@/app/components/icones';
import { decision } from '@/lib/lecture';
import type { Trend } from '@/lib/modele';
import { notifier } from '@/lib/notification';
import { useSuivies } from '@/lib/suivi';

/**
 * Briques de la révision G16 (Product) : la décision d'abord, partout la
 * même (feed, fiche, Mes tendances, fenêtre de lancement).
 */

export function Fleche({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <IconeFleche
      className={`${className} transition-transform group-hover:translate-x-0.5`}
    />
  );
}

/** Étoile pour suivre ou ne plus suivre une tendance. */
export function Etoile({
  id,
  className = '',
}: {
  id: string;
  className?: string;
}) {
  const { ids, basculer } = useSuivies();
  const on = ids.includes(id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? 'Ne plus suivre' : 'Suivre'}
      title={on ? 'Ne plus suivre' : 'Suivre'}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        basculer(id);
        notifier({
          titre: on ? 'Retirée de vos tendances' : 'Ajoutée à vos tendances',
          type: 'favori',
        });
      }}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 transition-colors ${on ? 'bg-lueur/15 text-lueur ring-lueur/40' : 'text-texte/70 ring-white/15 hover:bg-white/10 hover:text-texte'} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-[18px] w-[18px]"
        fill={on ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" />
      </svg>
    </button>
  );
}

/** Pastille courte : « Durable · À lancer ». */
export function PastilleDecision({
  trend,
  recommandation,
}: {
  trend: Trend;
  recommandation?: string | null;
}) {
  const l = decision(trend, recommandation);
  return (
    <span
      className={`ti-pastille ${l.ton.cls} inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium`}
    >
      <span className="ti-point h-1.5 w-1.5 rounded-full" />
      {l.verdict} · {l.ton.court}
    </span>
  );
}

/** Bloc décision : titre, verdict, score et la raison en une phrase. */
export function CarteDecision({
  trend,
  recommandation,
  grand = false,
}: {
  trend: Trend;
  recommandation?: string | null;
  grand?: boolean;
}) {
  const l = decision(trend, recommandation);
  return (
    <div className={`ti-decision ${l.ton.cls} rounded-2xl px-4 py-3`}>
      <p
        className={`flex flex-wrap items-center gap-x-2 gap-y-1 font-medium ${grand ? 'text-[19px]' : 'text-[16px]'}`}
      >
        <span className="ti-point h-2 w-2 rounded-full" />
        <span className="ti-ton-txt">{l.titre}</span>
        <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-normal text-texte/85 tabular-nums">
          {l.verdict} · {trend.score}/100
        </span>
      </p>
      <p className="mt-1 text-[13.5px] leading-snug text-texte/80">
        {l.raison}
      </p>
    </div>
  );
}

/** En tête de chaque onglet de fiche : la question métier et sa réponse. */
export function BlocReponse({
  question,
  titre,
  texte,
  faits,
}: {
  question: string;
  titre: string;
  texte?: string;
  faits?: [string, string][];
}) {
  return (
    <section className="verre verre-vedette p-5">
      <p className="text-[13px] text-white/75">{question}</p>
      <p className="mt-1 text-[26px] leading-[1.15] font-medium tracking-[-0.02em]">
        {titre}
      </p>
      {texte && (
        <p className="mt-2 text-[15px] leading-snug text-white/90">{texte}</p>
      )}
      {faits && faits.length > 0 && (
        <dl
          className={`ti-faits mt-5 grid ${faits.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}
        >
          {faits.map(([k, v]) => (
            <div key={k}>
              <dt className="text-[12px] text-white/70">{k}</dt>
              <dd className="mt-1 text-[19px] leading-tight tabular-nums">
                {v}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/** Petit « i » : comment le score de durabilité est calculé. */
export function InfoScore({ className = '' }: { className?: string }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <span className={`group relative inline-flex align-middle ${className}`}>
      <button
        type="button"
        aria-label="Comment le score est calculé"
        aria-expanded={ouvert}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOuvert((o) => !o);
        }}
        onBlur={() => setOuvert(false)}
        className="grid h-[18px] w-[18px] place-items-center rounded-full text-[11px] leading-none font-semibold text-texte/70 ring-1 ring-white/30 hover:text-texte hover:ring-white/60"
      >
        i
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute top-6 right-0 z-40 w-72 rounded-xl p-3 text-left text-[13px] leading-snug font-normal text-texte/90 shadow-[0_20px_50px_-12px_rgb(0_0_0/0.9)] ring-1 ring-white/15 transition-opacity bg-[#0b1222] group-hover:opacity-100 ${ouvert ? 'opacity-100' : 'opacity-0'}`}
      >
        <span className="block font-medium text-texte">
          Score de durabilité, sur 100
        </span>
        Calculé par l’équipe Data à partir de Google Trends (France), Wikipedia
        et Google News :
        <span className="mt-1.5 block">
          40 % évolution (croissance sur 12 mois et 5 ans), 30 % récurrence
          (temps passé près du pic), 30 % diffusion (sources et médias qui en
          parlent).
        </span>
        <span className="mt-1.5 block text-texte/70">
          35 et plus : durable · 25 à 34 : à surveiller · moins de 25 : buzz.
        </span>
      </span>
    </span>
  );
}
