'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import CourbeLumineuse from '@/app/components/CourbeLumineuse';
import {
  Etoile,
  Fleche,
  InfoScore,
  PastilleDecision,
} from '@/app/components/Decision';
import Illustration from '@/app/components/Illustration';
import { StatutLancement } from '@/app/components/Lancer';
import { type Conseil, useAvis } from '@/lib/avis';
import {
  CYCLE,
  direction,
  dureeSens,
  etapeCycle,
  libelleMois,
} from '@/lib/indicateurs';
import { type Lancements, useLancements } from '@/lib/lancements';
import { decision, ORDRE_OPPORTUNITE } from '@/lib/lecture';
import { METIERS, type Trend, variation12Mois } from '@/lib/modele';
import { nomPays } from '@/lib/pays';
import { photo } from '@/lib/photos';
import { useSuivies } from '@/lib/suivi';

type Filtre = 'tous' | 'lancer' | 'lancees' | 'hausse' | 'baisse';
type Periode = '12M' | '24M' | '5A';
type Avis = Record<string, { recommandation: string }>;

const ROUGE = '#ec8a7d';
const BLEU = '#7fb6ff';
const annee = (i: number) => new Date(2021, 11 + i, 1).getFullYear();

const FILTRES: [Filtre, string][] = [
  ['tous', 'suivies'],
  ['lancer', 'à lancer'],
  ['lancees', 'lancées'],
  ['hausse', 'en hausse'],
  ['baisse', 'en baisse'],
];

function garder(
  t: Trend,
  f: Filtre,
  avis: Avis,
  lancements: Lancements,
): boolean {
  if (f === 'tous') return true;
  if (f === 'lancer')
    return (
      decision(t, avis[t.id]?.recommandation).opportunite === 'favorable' &&
      !lancements[t.id]
    );
  if (f === 'lancees') return !!lancements[t.id];
  return direction(t) === f;
}

/**
 * Mes tendances : un titre, des chiffres qui servent de filtres, puis une
 * carte par tendance suivie (décision, chiffres clés, courbe, lancement).
 */
export default function Favoris({
  trends,
  avis = {},
}: {
  trends: Trend[];
  /** Dernier avis de l'équipe Data par tendance */
  avis?: Avis;
}) {
  const { ids, basculer } = useSuivies();
  const lancements = useLancements();
  const [filtre, setFiltre] = useState<Filtre>('tous');
  const [periode, setPeriode] = useState<Periode>('24M');

  const favoris = useMemo(
    () =>
      ids
        .map((id) => trends.find((t) => t.id === id))
        .filter((t): t is Trend => Boolean(t)),
    [ids, trends],
  );
  const ordre = (t: Trend) =>
    ORDRE_OPPORTUNITE[decision(t, avis[t.id]?.recommandation).opportunite];
  const visibles = favoris
    .filter((t) => garder(t, filtre, avis, lancements))
    .sort((a, b) => ordre(a) - ordre(b) || b.score - a.score);
  // Suggestions : les tendances qui montent le plus et ne sont pas suivies
  const suggestions = trends
    .filter((t) => !ids.includes(t.id) && direction(t) === 'hausse')
    .sort((a, b) => variation12Mois(b) - variation12Mois(a))
    .slice(0, 4);

  return (
    <div className="relative">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-[40px] leading-none font-normal tracking-[-0.03em] sm:text-[52px]">
            Mes tendances
          </h1>
          <div
            role="group"
            aria-label="Filtrer"
            className="mt-6 flex flex-wrap gap-2"
          >
            {FILTRES.map(([f, libelle]) => (
              <button
                key={f}
                type="button"
                aria-pressed={filtre === f}
                onClick={() => setFiltre(f)}
                className={`flex items-baseline gap-2 rounded-full px-4 py-2 text-[14px] ring-1 transition-colors ${filtre === f ? 'bg-white text-espace ring-white' : 'text-texte/80 ring-white/15 hover:bg-white/10'}`}
              >
                <span className="text-[20px] leading-none tabular-nums">
                  {favoris.filter((t) => garder(t, f, avis, lancements)).length}
                </span>
                {libelle}
              </button>
            ))}
          </div>
          <MesAvis ids={favoris.map((t) => t.id)} />
        </div>
        <Pilules
          libelle="Période"
          valeurs={[
            ['12M', '12 mois'],
            ['24M', '2 ans'],
            ['5A', '5 ans'],
          ]}
          actif={periode}
          choisir={setPeriode}
        />
      </div>

      {visibles.length === 0 ? (
        <p className="verre mt-10 p-8 text-brume">
          {favoris.length === 0
            ? 'Aucune tendance suivie. Ajoutez-en avec l’étoile, ici ou depuis le feed.'
            : 'Aucune tendance dans ce filtre.'}
        </p>
      ) : (
        <ul className="mt-10 grid grid-cols-1 gap-6 xl:grid-cols-2">
          {visibles.map((t, i) => (
            <li
              key={t.id}
              className="min-w-0 monte"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <CarteSuivie
                trend={t}
                periode={periode}
                recommandation={avis[t.id]?.recommandation}
              />
            </li>
          ))}
        </ul>
      )}

      {suggestions.length > 0 && (
        <section aria-labelledby="suggestions" className="mt-16">
          <h2 id="suggestions" className="text-2xl font-normal">
            À ajouter : elles montent le plus
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {suggestions.map((t) => (
              <li
                key={t.id}
                className="verre flex min-w-0 items-center gap-4 rounded-[1.6rem]! p-4"
              >
                <Illustration id={t.id} nom={t.nom} className="h-14 w-14" />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/tendance/${t.id}`}
                    className="block truncate text-[17px] hover:text-lueur"
                  >
                    {t.nom}
                  </Link>
                  <p className="text-sm text-lueur">
                    ↑ +{variation12Mois(t)} % sur 12 mois
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => basculer(t.id)}
                  aria-label={`Ajouter ${t.nom} à mes tendances`}
                  className="grid h-10 w-10 place-items-center rounded-full text-xl text-ambre ring-1 ring-white/10 transition-colors hover:bg-ambre/15"
                >
                  ☆
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Une carte plus éditoriale : photo, décision, chiffres, courbe, action. */
function CarteSuivie({
  trend,
  periode,
  recommandation,
}: {
  trend: Trend;
  periode: Periode;
  recommandation?: string;
}) {
  const l = decision(trend, recommandation);
  const sens = direction(trend);
  const v12 = variation12Mois(trend);
  const duree = dureeSens(trend);
  const n = { '12M': 12, '24M': 24, '5A': trend.courbe.length }[periode];
  const debut = trend.courbe.length - n;
  const points = trend.courbe.slice(debut).map((valeur, i) => ({
    libelle: `${libelleMois(debut + i)}. ${annee(debut + i)}`,
    valeur,
  }));
  const couleur = sens === 'baisse' ? ROUGE : BLEU;
  const src = photo(trend.id);
  const chiffres: [string, string, string?, string?][] = [
    ['Score', `${trend.score}`, '/100'],
    [
      '12 mois',
      `${v12 >= 0 ? '+' : '−'}${Math.abs(v12)} %`,
      '',
      v12 >= 0 ? 'text-lueur' : 'text-alerte',
    ],
    ['Phase', CYCLE[etapeCycle(trend)]],
    ['Pays', String(trend.pays.length)],
  ];

  return (
    <article className="ti-suivie verre flex h-full flex-col overflow-hidden p-0!">
      <div className="relative h-48 overflow-hidden">
        {src ? (
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <Illustration
            id={trend.id}
            nom={trend.nom}
            className="absolute inset-0 h-full w-full rounded-none!"
          />
        )}
        <span className="ti-voile absolute inset-0" />
        <div className="absolute inset-x-4 top-4 flex items-start justify-between">
          <PastilleDecision trend={trend} recommandation={recommandation} />
          <Etoile id={trend.id} className="bg-[#03060d]/60 backdrop-blur" />
        </div>
        <div className="absolute inset-x-5 bottom-4">
          <h2 className="text-[32px] leading-none font-medium tracking-[-0.02em]">
            {trend.nom}
          </h2>
          <p className="mt-1.5 text-[13.5px] text-texte/75">
            {METIERS[trend.metier]} · {nomPays(trend.pays[0])}
          </p>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p
          className={`${l.ton.cls} ti-ton-txt text-[20px] leading-tight font-medium`}
        >
          {l.titre}
        </p>
        <p className="mt-1 text-[14px] text-texte/70">{l.raison}</p>
        <dl className="mt-5 grid grid-cols-2 gap-y-4 sm:grid-cols-4">
          {chiffres.map(([nom, valeur, unite, cls], i) => (
            <div key={nom} className={i ? 'ti-sep' : ''}>
              <dt className="flex items-center gap-1.5 text-[12px] text-texte/55">
                {nom}
                {i === 0 && (
                  <InfoScore className="[&_[role=tooltip]]:right-auto [&_[role=tooltip]]:left-0" />
                )}
              </dt>
              <dd
                className={`mt-1 text-[22px] leading-none font-light tabular-nums ${cls ?? ''}`}
              >
                {valeur}
                {unite && (
                  <span className="text-[13px] text-texte/45">{unite}</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 -mx-1">
          <CourbeLumineuse
            libelle={`Évolution de ${trend.nom}`}
            points={points}
            min={0}
            max={100}
            hauteur={110}
            etiquettesX={periode === '12M' ? 6 : 5}
            couleur={couleur}
            formatBulle={(p) => `${p.libelle}\nIndice ${p.valeur}`}
          />
        </div>
        <p
          className={`mt-3 flex items-center gap-2 text-[13.5px] ${sens === 'baisse' ? 'text-alerte' : sens === 'hausse' ? 'text-lueur' : 'text-texte/60'}`}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: couleur }}
          />
          {sens === 'stable'
            ? 'Stable'
            : `${duree.monte ? 'En hausse' : 'En baisse'} depuis ${duree.mois} mois`}
        </p>
        <div className="mt-5 flex flex-col gap-2 border-t border-white/10 pt-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <StatutLancement trend={trend} recommandation={recommandation} />
          </div>
          <Link
            href={`/tendance/${trend.id}`}
            className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-[14px] ring-1 ring-white/20 hover:bg-white/10"
          >
            Voir la fiche
            <Fleche />
          </Link>
        </div>
      </div>
    </article>
  );
}

function Pilules<T extends string>({
  libelle,
  valeurs,
  actif,
  choisir,
}: {
  libelle: string;
  valeurs: [T, string][];
  actif: T;
  choisir: (v: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={libelle}
      className="flex rounded-full p-1 verre-fonce"
    >
      {valeurs.map(([v, texte]) => (
        <button
          key={v}
          type="button"
          aria-pressed={actif === v}
          onClick={() => choisir(v)}
          className={`rounded-full px-4 py-2 text-sm transition-colors ${
            actif === v
              ? 'bg-white/90 text-espace'
              : 'text-texte/90 hover:text-texte'
          }`}
        >
          {texte}
        </button>
      ))}
    </div>
  );
}

/** Résumé de mes avis sur mes favoris : combien j'en conseillerais. */
function MesAvis({ ids }: { ids: string[] }) {
  const { avis } = useAvis();
  const donnes = ids.filter((id) => avis[id]);
  if (!donnes.length) return null;
  const compte = (c: Conseil) =>
    donnes.filter((id) => avis[id].conseil === c).length;
  return (
    <p className="mt-2 text-[14px] text-brume">
      Mes avis : {compte('investir')} à investir · {compte('attendre')} en
      attente · {compte('non')} à éviter
    </p>
  );
}
