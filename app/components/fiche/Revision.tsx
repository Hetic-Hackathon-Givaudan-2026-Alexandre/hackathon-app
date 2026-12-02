'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import CourbeLumineuse from '@/app/components/CourbeLumineuse';
import { BlocReponse, InfoScore } from '@/app/components/Decision';
import Illustration from '@/app/components/Illustration';
import { IconeChevronG } from '@/app/components/icones';
import type { Proposition } from '@/lib/catalogue';
import type { Combinaison } from '@/lib/combinaisons';
import {
  CYCLE,
  emergences,
  etapeAuMois,
  etapeCycle,
  libelleMois,
  moisLong,
  seriePrix,
  statsPrix,
} from '@/lib/indicateurs';
import { decision } from '@/lib/lecture';
import type { ProchainMarche } from '@/lib/marche';
import {
  ETATS,
  etat,
  nomCourt,
  type Trend,
  variation12Mois,
} from '@/lib/modele';
import { nomPays, PAYS } from '@/lib/pays';
import { type Ressource, ressource } from '@/lib/ressources';

/**
 * Révision G16 (Product) de la fiche : chaque onglet commence par sa
 * réponse, la décision d'abord, toute l'information clé dès l'ouverture.
 */

type OngletFiche =
  'apercu' | 'ressources' | 'combinaisons' | 'prix' | 'historique' | 'impact';

const annee = (i: number) => new Date(2021, 11 + i, 1).getFullYear();
const moisCourt = (i: number) => `${libelleMois(i)}. ${annee(i)}`;
const signe = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(v)} %`;

/** « Mars 2027 » : aujourd'hui + n mois. */
function moisPlus(n: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

/** Aperçu : la carte décision (verdict, date clé, ce que nous ferions). */
export function HeroDecision({
  trend,
  action,
  prochain,
  recommandation,
}: {
  trend: Trend;
  action: string;
  prochain?: ProchainMarche;
  recommandation?: string | null;
}) {
  const l = decision(trend, recommandation);
  const ton = {
    favorable: 'ti-hero-ok',
    'a-confirmer': 'ti-hero-att',
    passee: 'ti-hero-non',
  }[l.opportunite];
  const date = prochain && PAYS[prochain.pays] && l.opportunite !== 'passee';
  return (
    <section aria-label="L'essentiel" className={`ti-hero ${ton}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="ti-hero-lab">
            {l.verdict} · {l.ton.court}
          </p>
          <p className="mt-2 text-[34px] leading-[1.05] font-medium tracking-[-0.03em]">
            {l.titre}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[34px] leading-none font-light tabular-nums">
            {trend.score}
          </p>
          <p className="mt-1 flex items-center justify-end gap-1.5 text-[12px] text-texte/55">
            score /100 <InfoScore />
          </p>
        </div>
      </div>
      {date && (
        <div className="mt-5 flex items-end justify-between gap-4 border-t border-white/10 pt-4">
          <div>
            <p className="text-[12.5px] text-texte/60">À lancer avant</p>
            <p className="mt-1 text-[30px] leading-none font-medium tracking-[-0.02em] first-letter:uppercase">
              {moisPlus(prochain.delaiMin)}
            </p>
          </div>
          <p className="max-w-[230px] text-right text-[13px] leading-snug text-texte/60">
            pour arriver avant la vague {nomPays(prochain.pays)} (dans{' '}
            {prochain.delaiMin} à {prochain.delaiMax} mois, estimation)
          </p>
        </div>
      )}
      <p className="mt-4 text-[15px] leading-relaxed text-texte/85">
        {action}
        {l.parData && ' Avis de l’équipe Data inclus.'}
      </p>
    </section>
  );
}

/** Aperçu : quatre chiffres cliquables et les alertes matière ou prix. */
export function Synthese({
  trend,
  proposition: p,
  combo,
  prochain,
  choisir,
  setFocus,
}: {
  trend: Trend;
  proposition: Proposition;
  combo?: Combinaison;
  prochain?: ProchainMarche;
  choisir: (o: OngletFiche) => void;
  setFocus: (pays: string | null) => void;
}) {
  const v12 = variation12Mois(trend);
  const src = useMemo(() => ressource(trend.id), [trend.id]);
  const p0 = src?.producteurs[0];
  const matiere = p.auCatalogue ?? p.alternatives[0]?.arome ?? null;
  const prix = statsPrix(seriePrix(trend, matiere, 'global'));
  const delai = p.auCatalogue ? 1 : Math.max(4, p.delaiMois);
  const alertes = [
    p0 && p0.part >= 60
      ? ([
          `${p0.part} % de la matière vient de ${nomPays(p0.pays)}`,
          'ressources',
        ] as const)
      : null,
    prix.evol12 >= 10
      ? ([`Prix matière +${prix.evol12} % sur un an`, 'prix'] as const)
      : null,
  ].filter((a) => a !== null);

  const tuile = (
    cle: string,
    libelle: string,
    valeur: string,
    sous: string,
    onClick: () => void,
    cls = '',
  ) => (
    <button
      key={cle}
      type="button"
      onClick={onClick}
      className={`ti-kpi group ${cls}`}
    >
      <span className="flex items-center justify-between ds-micro">
        {libelle}
        <span className="text-[14px] opacity-40 transition-opacity group-hover:opacity-100">
          →
        </span>
      </span>
      <span className="mt-2 block truncate text-[28px] leading-none font-light tracking-[-0.02em] tabular-nums">
        {valeur}
      </span>
      <span className="mt-2 block truncate text-[12.5px] text-texte/55">
        {sous}
      </span>
    </button>
  );

  return (
    <section aria-label="Les chiffres clés">
      <div className="grid grid-cols-2 gap-2.5">
        {tuile(
          'interet',
          'Intérêt 12 mois',
          signe(v12),
          `${trend.pays.length} pays · ${CYCLE[etapeCycle(trend)].toLowerCase()}`,
          () => choisir('impact'),
          v12 >= 0 ? 'ti-kpi-ok' : 'ti-kpi-non',
        )}
        {prochain && PAYS[prochain.pays]
          ? tuile(
              'marche',
              'Prochain marché',
              nomPays(prochain.pays),
              `${prochain.probabilite} % · dans ${prochain.delaiMin} à ${prochain.delaiMax} mois`,
              () => setFocus(prochain.pays),
            )
          : tuile(
              'pays',
              'Pays touchés',
              String(trend.pays.length),
              'Voir la diffusion',
              () => choisir('historique'),
            )}
        {tuile(
          'arome',
          'Arôme Givaudan',
          p.auCatalogue
            ? 'Au catalogue'
            : p.aDevelopper
              ? 'À développer'
              : 'À créer',
          p.auCatalogue
            ? `${p.auCatalogue.nom} · prêt en 1 mois`
            : `Prêt en ≈ ${delai} mois`,
          () => choisir('ressources'),
        )}
        {combo
          ? tuile(
              'accord',
              'Accord conseillé',
              combo.partenaire.nom,
              combo.concept,
              () => choisir('combinaisons'),
            )
          : tuile(
              'matiere',
              'Matière',
              p0 ? nomPays(p0.pays) : '—',
              p0 ? `${p0.part} % de l’offre` : 'À compléter',
              () => choisir('ressources'),
            )}
      </div>
      {alertes.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {alertes.map(([texte, onglet]) => (
            <button
              key={texte}
              type="button"
              onClick={() => choisir(onglet)}
              className="flex items-center gap-2 rounded-full bg-[#f3c98b]/[0.08] px-3 py-1.5 text-[13px] text-[#f3c98b] ring-1 ring-[#f3c98b]/25 hover:bg-[#f3c98b]/[0.14]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#f3c98b]" />
              {texte}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export function ReponseRessources({
  proposition: p,
  source,
}: {
  proposition: Proposition;
  source: Ressource | null;
}) {
  const p0 = source?.producteurs[0];
  const delai = p.auCatalogue ? 1 : Math.max(4, p.delaiMois);
  return (
    <BlocReponse
      question="Peut-on la produire ?"
      titre={
        p.auCatalogue
          ? `Oui : ${p.auCatalogue.nom} est au catalogue`
          : p.aDevelopper
            ? `À développer : ${p.aDevelopper.nom}`
            : 'Arôme à créer'
      }
      texte={
        p0
          ? p0.part >= 60
            ? `${nomPays(p0.pays)} fournit ${p0.part} % de la matière : dépendance forte, prévoir une deuxième origine avec les Achats.`
            : 'Matière répartie entre plusieurs origines : risque d’approvisionnement limité.'
          : 'Origines à compléter par les Achats.'
      }
      faits={[
        ['Arôme', p.auCatalogue ? 'Au catalogue' : 'À créer'],
        ['Prêt en', p.auCatalogue ? '1 mois' : `≈ ${delai} mois`],
        [
          'Origine n°1',
          p0 ? `${nomPays(p0.pays)} · ${p0.part} %` : 'À compléter',
        ],
      ]}
    />
  );
}

export function ReponseCombos({
  trend,
  combos,
}: {
  trend: Trend;
  combos: Combinaison[];
}) {
  const c = combos[0];
  return (
    <BlocReponse
      question="Avec quoi l’associer ?"
      titre={c ? c.concept : 'Pas d’association solide pour l’instant'}
      texte={
        c
          ? `${nomCourt(trend)} × ${c.partenaire.nom}${c.innovation ? ` : ${c.innovation}` : ''}. ${combos.length} piste${combos.length > 1 ? 's' : ''} au total.`
          : 'À revoir quand de nouvelles tendances montent.'
      }
    />
  );
}

export function ReponsePrix({
  stats,
  format,
}: {
  stats: ReturnType<typeof statsPrix>;
  format: (v: number) => string;
}) {
  const k = stats.evol12;
  return (
    <BlocReponse
      question="Combien va-t-elle coûter ?"
      titre={
        k >= 10
          ? 'Prix en hausse : sécuriser les volumes tôt'
          : k <= -5
            ? 'Prix en baisse : bon moment pour acheter'
            : 'Prix stable : pas d’urgence'
      }
      texte={`${format(stats.actuel)} aujourd’hui, ${signe(k)} sur 12 mois, volatilité ${stats.volatilite[0].toLowerCase()}.`}
    />
  );
}

export function ReponseAnalyse({ trend }: { trend: Trend }) {
  const c = (
    [
      ['l’évolution', trend.evolution],
      ['la récurrence', trend.recurrence],
      ['la diffusion', trend.diffusion],
    ] as const
  )
    .slice()
    .sort((a, b) => b[1] - a[1]);
  return (
    <BlocReponse
      question="Pourquoi ce score ?"
      titre={`${ETATS[etat(trend.score)]} : ${trend.score}/100`}
      texte={`Portée surtout par ${c[0][0]} (${c[0][1]}/100), freinée par ${c[2][0]} (${c[2][1]}/100).`}
    />
  );
}

const VITESSES = [
  { id: 1, ms: 110, libelle: '×1' },
  { id: 2, ms: 55, libelle: '×2' },
  { id: 4, ms: 26, libelle: '×4' },
];

function BoutonLecture({
  lecture,
  onClick,
}: {
  lecture: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={lecture ? 'Pause' : 'Lecture'}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-espace"
    >
      {lecture ? (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
          <rect x={6} y={5} width={4} height={14} rx={1} />
          <rect x={14} y={5} width={4} height={14} rx={1} />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor">
          <path d="M7 4.5v15l13-7.5z" />
        </svg>
      )}
    </button>
  );
}

/** Onglet Diffusion : d'où elle vient, où elle va, et la rejouer. */
export function Diffusion({
  trend,
  mois,
  setMois,
  focus,
  setFocus,
}: {
  trend: Trend;
  mois: number;
  setMois: (m: number) => void;
  focus: string | null;
  setFocus: (pays: string | null) => void;
}) {
  const dernier = trend.courbe.length - 1;
  const [lecture, setLecture] = useState(false);
  const [vitesse, setVitesse] = useState(2);
  const e = useMemo(() => emergences(trend), [trend]);
  const points = useMemo(
    () =>
      trend.courbe.map((valeur, i) => ({ libelle: String(annee(i)), valeur })),
    [trend],
  );
  const courant = useRef(mois);
  courant.current = mois;

  // Arrivée sur l'onglet : on montre aujourd'hui
  useEffect(() => {
    setMois(dernier);
  }, [trend.id]);
  // Pendant la lecture, le globe suit le dernier pays touché
  useEffect(() => {
    if (!lecture) return;
    const d = e.filter((x) => x.mois <= mois).slice(-1)[0];
    if (d) setFocus(d.pays);
  }, [lecture, mois]);
  useEffect(() => {
    if (!lecture) return;
    const ms = VITESSES.find((v) => v.id === vitesse)?.ms ?? 55;
    let debut = performance.now();
    let depart = courant.current;
    let id = 0;
    const pas = (now: number) => {
      const m = Math.min(dernier, depart + Math.floor((now - debut) / ms));
      if (m !== courant.current) setMois(m);
      if (m >= dernier) return setLecture(false);
      id = requestAnimationFrame(pas);
    };
    id = requestAnimationFrame((now) => {
      debut = now;
      depart = courant.current;
      pas(now);
    });
    return () => cancelAnimationFrame(id);
  }, [lecture, vitesse, dernier, setMois]);

  const phase = etapeAuMois(trend, mois);
  const touches = e.filter((x) => x.mois <= mois).length;
  const jouer = () => {
    if (!lecture && mois >= dernier)
      setMois(Math.max(0, (e[0]?.mois ?? 0) - 2));
    setLecture((x) => !x);
  };
  const aujourdhui = mois >= dernier && !lecture;

  return (
    <div className="space-y-5">
      <BlocReponse
        question="Comment s’est-elle diffusée ?"
        titre={
          e[0]
            ? `Née en ${nomPays(e[0].pays)}, ${moisCourt(e[0].mois).toLowerCase()}`
            : 'Origine à compléter'
        }
        texte={`${e.length} pays touchés. Aujourd’hui : ${CYCLE[etapeCycle(trend)].toLowerCase()}.`}
        faits={[
          ['Origine', e[0] ? nomPays(e[0].pays) : '—'],
          ['Pays touchés', String(e.length)],
          ['Phase', CYCLE[etapeCycle(trend)]],
        ]}
      />
      <section className="tuile p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[18px]">Rejouer sa diffusion</p>
          <div
            role="group"
            aria-label="Vitesse"
            className="flex rounded-full bg-white/[0.06] p-0.5"
          >
            {VITESSES.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={vitesse === v.id}
                onClick={() => setVitesse(v.id)}
                className={`rounded-full px-2 py-0.5 text-[12px] tabular-nums ${vitesse === v.id ? 'bg-white/90 text-espace' : 'text-texte/70'}`}
              >
                {v.libelle}
              </button>
            ))}
          </div>
        </div>
        <ol className="mt-4 grid grid-cols-4 gap-1.5">
          {CYCLE.map((c, k) => (
            <li key={c}>
              <span
                className={`block h-1.5 rounded-full ${k < phase ? 'bg-lueur/50' : k === phase ? 'bg-lueur' : 'bg-white/15'}`}
              />
              <span
                className={`mt-2 block text-[12px] ${k === phase ? 'font-medium text-texte' : 'text-texte/50'}`}
              >
                {c}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex items-center gap-3">
          <BoutonLecture lecture={lecture} onClick={jouer} />
          <div>
            <p className="text-[18px] leading-none tabular-nums">
              {aujourdhui ? 'Aujourd’hui' : moisLong(mois)}
            </p>
            <p className="mt-1 text-[12.5px] text-texte/60">
              {aujourdhui
                ? 'Appuyez pour rejouer depuis le début'
                : `Indice ${trend.courbe[mois]} · ${touches} pays touché${touches > 1 ? 's' : ''}`}
            </p>
          </div>
        </div>
        <div className="mt-10">
          <CourbeLumineuse
            libelle={`Intérêt pour ${trend.nom}`}
            points={points}
            min={0}
            max={100}
            hauteur={110}
            etiquettesX={6}
            selection={mois}
            onSelection={setMois}
            formatBulle={(p) => {
              const i = points.indexOf(p);
              return `${moisCourt(i >= 0 ? i : mois)}\nIndice ${p.valeur}`;
            }}
          />
        </div>
      </section>
      <section className="tuile p-4">
        <p className="text-[18px]">Pays touchés</p>
        <ol className="mt-2 space-y-0.5">
          {e.map((x, i) => {
            const on = x.mois <= mois;
            return (
              <li key={x.pays}>
                <button
                  type="button"
                  onClick={() => {
                    setMois(x.mois);
                    setFocus(focus === x.pays ? null : x.pays);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[14px] ${focus === x.pays ? 'bg-white/10' : 'hover:bg-white/[0.06]'}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${on ? 'bg-lueur' : 'bg-white/20'}`}
                  />
                  <span className={on ? 'text-texte' : 'text-texte/50'}>
                    {nomPays(x.pays)}
                    {i === 0 ? ' · origine' : ''}
                  </span>
                  <span className="ml-auto text-[12.5px] text-texte/50 tabular-nums">
                    {moisCourt(x.mois)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

/** Précédente / suivante (par score), sous la fiche ; Maj + ← → au clavier. */
export function NavFiches({
  trend,
  toutes,
}: {
  trend: Trend;
  toutes: Trend[];
}) {
  const router = useRouter();
  const liste = useMemo(
    () => [...toutes].sort((a, b) => b.score - a.score),
    [toutes],
  );
  const i = Math.max(
    0,
    liste.findIndex((x) => x.id === trend.id),
  );
  const n = liste.length;
  const voisine = (d: number) => liste[(i + d + n) % n];
  const aller = (d: number) => router.push(`/tendance/${voisine(d).id}`);

  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      if (
        !e.shiftKey ||
        (e.target as HTMLElement | null)?.closest?.(
          'input, textarea, select, [role=dialog]',
        )
      )
        return;
      if (e.key === 'ArrowRight') aller(1);
      else if (e.key === 'ArrowLeft') aller(-1);
    };
    window.addEventListener('keydown', clavier);
    return () => window.removeEventListener('keydown', clavier);
  });

  if (n < 2) return null;
  const bouton = (d: -1 | 1) => {
    const x = voisine(d);
    return (
      <button
        key={d}
        type="button"
        onClick={() => aller(d)}
        onPointerEnter={() => router.prefetch(`/tendance/${x.id}`)}
        aria-label={`${d < 0 ? 'Tendance précédente' : 'Tendance suivante'} : ${nomCourt(x)}`}
        className={`ti-car ${d < 0 ? 'ti-car-g' : 'ti-car-d'}`}
      >
        <IconeChevronG className={`h-5 w-5 ${d > 0 ? 'rotate-180' : ''}`} />
        <span className="ti-car-tip">
          <Illustration id={x.id} nom={x.nom} className="h-8 w-8 shrink-0" />
          <span>
            <span className="block text-[11px] text-texte/50">
              {d < 0 ? 'Précédente' : 'Suivante'} · {((i + d + n) % n) + 1}/{n}
            </span>
            <span className="block text-[14px]">{nomCourt(x)}</span>
          </span>
        </span>
      </button>
    );
  };
  return (
    <div className="ti-cargrp">
      {bouton(-1)}
      <span className="ti-car-cpt">
        {i + 1}
        <span className="text-texte/40"> / {n}</span>
      </span>
      {bouton(1)}
    </div>
  );
}
