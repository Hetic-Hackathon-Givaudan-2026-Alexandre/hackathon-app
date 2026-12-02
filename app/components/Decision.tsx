'use client';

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
