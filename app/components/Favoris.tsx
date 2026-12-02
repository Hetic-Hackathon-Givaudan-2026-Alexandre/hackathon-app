'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import CourbeLumineuse from '@/app/components/CourbeLumineuse';
import Illustration from '@/app/components/Illustration';
import MonAvis from '@/app/components/MonAvis';
import { CONSEILS, type Conseil, useAvis } from '@/lib/avis';
import { photo } from '@/lib/photos';
import { IconeFleche } from '@/app/components/icones';
import { BadgeEtat } from '@/app/components/ui';
import {
  CYCLE,
  direction,
  dureeSens,
  etapeCycle,
  libelleMois,
} from '@/lib/indicateurs';
import {
  etat,
  METIERS,
  type Trend,
  variation,
  variation12Mois,
} from '@/lib/modele';
import { nomPays } from '@/lib/pays';
import { useSuivies } from '@/lib/suivi';

type Filtre = 'tous' | 'hausse' | 'baisse';
type Periode = '12M' | '24M' | '5A';

const ROUGE = '#ec8a7d';
const BLEU = '#7fb6ff';
const annee = (i: number) => new Date(2021, 11 + i, 1).getFullYear();

/**
 * Onglet Favoris : chaque tendance favorite avec son évolution (courbe,
 * variation du score, sens et durée de la hausse ou de la baisse).
 */
export default function Favoris({ trends }: { trends: Trend[] }) {
  const { ids, basculer } = useSuivies();
  const [filtre, setFiltre] = useState<Filtre>('tous');
  const [periode, setPeriode] = useState<Periode>('24M');

  const favoris = useMemo(
    () =>
      ids
        .map((id) => trends.find((t) => t.id === id))
        .filter((t): t is Trend => Boolean(t)),
    [ids, trends],
  );
  const hausse = favoris.filter((t) => direction(t) === 'hausse').length;
  const baisse = favoris.filter((t) => direction(t) === 'baisse').length;
  const visibles = favoris.filter(
    (t) => filtre === 'tous' || direction(t) === filtre,
  );
  // Suggestions : les tendances qui montent le plus et ne sont pas en favoris
  const suggestions = trends
    .filter((t) => !ids.includes(t.id) && direction(t) === 'hausse')
    .sort((a, b) => variation12Mois(b) - variation12Mois(a))
    .slice(0, 4);

  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="mot-geant absolute -top-10 -left-[0.5vw] -z-10 text-[22vw] opacity-50 sm:-top-14 sm:text-[12vw]"
      >
        Tendances
      </span>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-[34px] leading-none font-medium tracking-[-0.035em] sm:text-[48px]">
            Mes <span className="accent">tendances</span>
          </h1>
          <p className="mt-4 text-[16px] text-texte/85">
            {favoris.length} suivie{favoris.length > 1 ? 's' : ''} ·{' '}
            <span className="text-lueur">{hausse} en hausse</span> ·{' '}
            <span className="text-alerte">{baisse} en baisse</span>
          </p>
          <MesAvis ids={favoris.map((t) => t.id)} />
        </div>
        <div className="flex flex-wrap gap-3">
          <Pilules
            libelle="Filtrer"
            valeurs={[
              ['tous', 'Toutes'],
              ['hausse', '↑ Hausse'],
              ['baisse', '↓ Baisse'],
            ]}
            actif={filtre}
            choisir={setFiltre}
          />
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
      </div>

      {favoris.length === 0 ? (
        <p className="verre mt-10 p-8 text-brume">
          Aucune tendance suivie pour l&apos;instant. Ajoutez-en depuis une
          fiche (menu « ⋯ ») ou parmi les suggestions ci-dessous.
        </p>
      ) : (
        <ul className="mt-10 grid grid-cols-1 gap-6 xl:grid-cols-2">
          {visibles.map((t, i) => (
            <li
              key={t.id}
              className="min-w-0 monte"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <CarteFavori
                trend={t}
                periode={periode}
                retirer={() => basculer(t.id)}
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

function CarteFavori({
  trend,
  periode,
  retirer,
}: {
  trend: Trend;
  periode: Periode;
  retirer: () => void;
}) {
  const { avis } = useAvis();
  const sens = direction(trend);
  const couleur = sens === 'baisse' ? ROUGE : BLEU;
  const v = variation(trend);
  const v12 = variation12Mois(trend);
  const duree = dureeSens(trend);
  const n = { '12M': 12, '24M': 24, '5A': trend.courbe.length }[periode];
  const debut = trend.courbe.length - n;
  const points = trend.courbe.slice(debut).map((valeur, i) => ({
    libelle:
      periode === '5A'
        ? String(annee(debut + i))
        : `${libelleMois(debut + i)} ${String(annee(debut + i)).slice(2)}`,
    valeur,
  }));

  return (
    <article
      className={`verre carte-vivante group relative overflow-hidden p-4 sm:p-6 ${sens === 'baisse' ? 'ring-1 ring-alerte/20' : ''}`}
    >
      {/* Photo de couverture, fondue dans la carte */}
      {photo(trend.id) && (
        <div
          aria-hidden="true"
          className="pointer-events-none relative -mx-4 -mt-4 -mb-14 h-32 overflow-hidden sm:-mx-6 sm:-mt-6 sm:h-36"
        >
          <img
            src={photo(trend.id)!}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
          />
          <span className="absolute inset-0 bg-gradient-to-b from-transparent via-[#141a26]/60 to-[#141a26]" />
        </div>
      )}
      <header className="relative flex items-start gap-4">
        <Illustration
          id={trend.id}
          nom={trend.nom}
          className="h-[72px] w-[72px]"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-[22px] leading-tight font-normal sm:text-[28px]">
              {trend.nom}
            </h2>
            <BadgeEtat etat={etat(trend.score)} />
          </div>
          <p className="mt-1 text-[15px] text-texte/85">
            {METIERS[trend.metier]} · {nomPays(trend.pays[0])}
          </p>
        </div>
        <button
          type="button"
          onClick={retirer}
          aria-label={`Retirer ${trend.nom} de mes tendances`}
          title="Retirer de mes tendances"
          className="grid h-10 w-10 place-items-center rounded-full text-xl text-ambre transition-colors hover:bg-white/10"
        >
          ★
        </button>
      </header>

      <dl className="relative mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        <div className="tuile min-w-0 px-3 py-3 sm:px-4">
          <dt className="text-[13px] text-texte/85">Score</dt>
          <dd className="mt-1 flex items-baseline gap-2">
            <span className="text-[24px] leading-none font-light tabular-nums sm:text-[30px]">
              {trend.score}
            </span>
            <span
              className={`text-sm tabular-nums ${v === null ? 'text-lueur' : v >= 0 ? 'text-lueur' : 'text-alerte'}`}
            >
              {v === null ? 'nouvelle' : `${v >= 0 ? '↑' : '↓'}${Math.abs(v)}`}
            </span>
          </dd>
        </div>
        <div className="tuile min-w-0 px-3 py-3 sm:px-4">
          <dt className="truncate text-[13px] text-texte/85">12 mois</dt>
          <dd
            className={`mt-1 text-[24px] leading-none font-light whitespace-nowrap tabular-nums sm:text-[30px] ${v12 >= 0 ? 'text-lueur' : 'text-alerte'}`}
          >
            {v12 >= 0 ? '+' : '−'}
            {Math.abs(v12)} %
          </dd>
        </div>
        <div className="tuile min-w-0 px-3 py-3 sm:px-4">
          <dt className="truncate text-[13px] text-texte/85">Cycle</dt>
          <dd className="mt-1 truncate text-[16px] leading-tight sm:text-[20px]">
            {CYCLE[etapeCycle(trend)]}
          </dd>
        </div>
      </dl>

      <div className="relative mt-4">
        <CourbeLumineuse
          libelle={`Évolution de ${trend.nom}`}
          points={points}
          min={0}
          max={100}
          hauteur={150}
          etiquettesX={periode === '12M' ? 6 : 5}
          couleur={couleur}
          formatBulle={(p) => `${p.libelle}\nIndice ${p.valeur}`}
        />
      </div>

      {/* Mon avis : ce que je conseillerais, à moi de trancher */}
      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 tuile">
        <span className="text-[14px] text-brume">
          {avis[trend.id]
            ? CONSEILS[avis[trend.id].conseil].libelle
            : 'Mon avis'}
        </span>
        <MonAvis trendId={trend.id} nom={trend.nom} compacte />
      </div>

      <footer className="relative mt-4 flex flex-wrap items-center justify-between gap-3">
        <p
          className={`flex items-center gap-2 text-[15px] ${sens === 'baisse' ? 'text-alerte' : sens === 'hausse' ? 'text-lueur' : 'text-brume'}`}
        >
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: couleur, boxShadow: `0 0 10px ${couleur}` }}
          />
          {sens === 'stable'
            ? 'Stable'
            : `${duree.monte ? 'En hausse' : 'En baisse'} depuis ${duree.mois} mois`}
        </p>
        <Link
          href={`/tendance/${trend.id}`}
          className="group inline-flex items-center gap-2 contour rounded-full px-4 py-2 text-sm transition-colors hover:bg-white/15"
        >
          Voir la fiche
          <IconeFleche className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </footer>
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
  if (!donnes.length)
    return (
      <p className="mt-2 text-[14px] text-brume">
        Donnez votre avis sur chaque tendance : investir, attendre ou pas.
      </p>
    );
  const compte = (c: Conseil) =>
    donnes.filter((id) => avis[id].conseil === c).length;
  return (
    <p className="mt-2 text-[14px] text-brume">
      Mes avis : {compte('investir')} à investir · {compte('attendre')} en
      attente · {compte('non')} à éviter
    </p>
  );
}
