'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import Compteur from '@/app/components/Compteur';
import CourbeLumineuse from '@/app/components/CourbeLumineuse';
import Globe, {
  type ArcGlobe,
  type MarqueurGlobe,
  type PointLumineux,
} from '@/app/components/Globe';
import Illustration from '@/app/components/Illustration';
import {
  IconeChevronG,
  IconeCouches,
  IconeFleche,
  IconeGlobe,
  IconeHausse,
  IconeLoupe,
  IconePersonnes,
  IconeSignet,
} from '@/app/components/icones';
import { BadgeEtat, Variation } from '@/app/components/ui';
import {
  audience,
  compact,
  CYCLE,
  emergences,
  etapeAuMois,
  libelleMois,
  moisLong,
  zonesGlobe,
} from '@/lib/indicateurs';
import { etat, type Trend, variation, variation12Mois } from '@/lib/modele';
import { PAYS } from '@/lib/pays';
import { photo } from '@/lib/photos';
import { useSuivies } from '@/lib/suivi';
import { VILLES } from '@/lib/villes';

const AUCUN_ARC: ArcGlobe[] = [];
/** Vitesses de lecture du voyage : millisecondes par mois. */
const VITESSES = [
  { id: 1, ms: 110, libelle: '×1' },
  { id: 2, ms: 55, libelle: '×2' },
  { id: 4, ms: 26, libelle: '×4' },
] as const;
type Vitesse = (typeof VITESSES)[number]['id'];

/**
 * Pose chaque tendance sur son pays d'origine puis les écarte les unes des
 * autres (quelques passes de répulsion) : toutes les photos restent visibles
 * et cliquables, même quand un pays en compte une dizaine.
 */
function disposer(trends: Trend[]) {
  const pts = trends.map((t) => {
    const p = PAYS[t.pays[0]];
    return { t, lat: p.lat, lng: p.lng, lat0: p.lat, lng0: p.lng };
  });
  // Écart de départ en spirale (déterministe)
  const rangs = new Map<string, number>();
  for (const q of pts) {
    const r = rangs.get(q.t.pays[0]) ?? 0;
    rangs.set(q.t.pays[0], r + 1);
    q.lat += r ? 2.6 * Math.sqrt(r) * Math.sin(r * 2.4) : 0;
    q.lng += r ? 2.6 * Math.sqrt(r) * Math.cos(r * 2.4) : 0;
  }
  const MIN = 7.6; // écart minimal, en degrés « à l'équateur »
  for (let passe = 0; passe < 120; passe++) {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i];
        const b = pts[j];
        const c = Math.max(
          0.3,
          Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180),
        );
        const dx = (b.lng - a.lng) * c;
        const dy = b.lat - a.lat;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= MIN) continue;
        const f = (MIN - d) / 2;
        const ux = (dx || 0.01) / d;
        const uy = dy / d;
        a.lng -= (ux * f) / c;
        a.lat -= uy * f;
        b.lng += (ux * f) / c;
        b.lat += uy * f;
      }
    }
    // Rappel léger vers le pays d'origine
    for (const q of pts) {
      q.lat += (q.lat0 - q.lat) * 0.012;
      q.lng += (q.lng0 - q.lng) * 0.012;
    }
  }
  return pts;
}
const annee = (i: number) => new Date(2021, 11 + i, 1).getFullYear();
const moisCourt = (i: number) => `${libelleMois(i)}. ${annee(i)}`;

/**
 * Accueil (maquette P1) : globe plein écran décalé à droite. « Explorer le
 * globe » libère le globe ; un clic sur un point ouvre le voyage dans le
 * temps : on voit la tendance émerger puis gagner les pays, mois par mois.
 */
export default function HeroGlobe({ trends }: { trends: Trend[] }) {
  const [exploration, setExploration] = useState(false);
  const { ids: suivies } = useSuivies();
  const [pays, setPays] = useState<string | null>(null);
  const [trendId, setTrendId] = useState<string | null>(null);
  const [mois, setMois] = useState(0);
  const [lecture, setLecture] = useState(false);
  const [vitesse, setVitesse] = useState<Vitesse>(2);
  // Au doigt, le globe ne capte les gestes qu'en exploration : sinon la page
  // ne pourrait plus défiler sur mobile
  const [tactile, setTactile] = useState(false);
  useEffect(() => {
    setTactile(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  const parPays = useMemo(() => {
    const m = new Map<string, Trend[]>();
    for (const t of trends) {
      for (const p of t.pays) m.set(p, [...(m.get(p) ?? []), t]);
    }
    for (const liste of m.values()) liste.sort((a, b) => b.score - a.score);
    return m;
  }, [trends]);

  const trend = trends.find((t) => t.id === trendId) ?? null;
  const dernier = (trend?.courbe.length ?? 60) - 1;

  // Lecture animée, calée sur l'affichage (requestAnimationFrame) : le mois
  // avance selon le temps écoulé, sans à-coups même si une image tarde
  const moisRef = useRef(mois);
  moisRef.current = mois;
  useEffect(() => {
    if (!lecture) return;
    const ms = VITESSES.find((v) => v.id === vitesse)?.ms ?? 55;
    let debut = performance.now();
    let depart = moisRef.current;
    let image = 0;
    const pas = (t: number) => {
      const m = Math.min(dernier, depart + Math.floor((t - debut) / ms));
      if (m !== moisRef.current) setMois(m);
      if (m >= dernier) {
        setLecture(false);
        return;
      }
      image = requestAnimationFrame(pas);
    };
    image = requestAnimationFrame((t) => {
      debut = t;
      depart = moisRef.current;
      pas(t);
    });
    return () => cancelAnimationFrame(image);
  }, [lecture, dernier, vitesse]);

  function choisirTendance(t: Trend) {
    const e = emergences(t);
    setTrendId(t.id);
    setMois(Math.max(0, (e[0]?.mois ?? 0) - 2));
    setLecture(true);
  }

  // Un clic sur une photo du globe : voyage dans le temps de cette tendance
  function ouvrirTendance(id: string) {
    const t = trends.find((x) => x.id === id);
    if (!t) return;
    setExploration(true);
    setPays(t.pays[0]);
    choisirTendance(t);
  }

  // Toutes les tendances, de la plus forte à la plus faible : ordre de
  // navigation du voyage (précédente / suivante, flèches du clavier)
  const ordre = useMemo(
    () => [...trends].sort((a, b) => b.score - a.score),
    [trends],
  );
  const position = trend ? ordre.findIndex((t) => t.id === trend.id) : -1;
  function voisine(sens: 1 | -1) {
    if (position < 0) return;
    const t = ordre[(position + sens + ordre.length) % ordre.length];
    ouvrirTendance(t.id);
  }
  const rappelVoisine = useRef({ voisine, fermerVoyage });
  rappelVoisine.current = { voisine, fermerVoyage };
  useEffect(() => {
    if (!trendId) return;
    const clavier = (e: KeyboardEvent) => {
      const cible = e.target as HTMLElement | null;
      if (cible?.closest?.('input, textarea, [contenteditable="true"]')) return;
      if (e.key === 'ArrowRight') rappelVoisine.current.voisine(1);
      else if (e.key === 'ArrowLeft') rappelVoisine.current.voisine(-1);
      else if (e.key === 'Escape') rappelVoisine.current.fermerVoyage();
    };
    window.addEventListener('keydown', clavier);
    return () => window.removeEventListener('keydown', clavier);
  }, [trendId]);

  function ouvrirPays(code: string) {
    const liste = parPays.get(code);
    if (!liste?.length) return;
    setExploration(true);
    setPays(code);
    choisirTendance(liste[0]);
  }

  function fermerVoyage() {
    setPays(null);
    setTrendId(null);
    setLecture(false);
  }

  // Points : un par pays (vue d'ensemble) ou ceux de la tendance (voyage)
  const { marqueurs, chiffres } = useMemo(() => {
    // Toutes les tendances sur le globe : leur photo, posée sur le pays
    // d'origine ; plusieurs tendances d'un même pays s'écartent en spirale
    const places = disposer(
      [...trends]
        .filter((t) => PAYS[t.pays[0]])
        .sort((a, b) => b.score - a.score),
    );
    const marqueurs: MarqueurGlobe[] = places.map(
      ({ t, lat, lng }): MarqueurGlobe => {
        const p = PAYS[t.pays[0]];
        const v = variation12Mois(t);
        return {
          id: t.id,
          lat,
          lng,
          taille: t.score >= 45 ? 'grand' : t.score >= 30 ? 'moyen' : 'petit',
          image: photo(t.id) ?? undefined,
          titre: t.nom,
          detail: `${v >= 0 ? '+' : '−'}${Math.abs(v)} % sur 12 mois · ${p.nom}`,
        };
      },
    );

    // Totaux simulés sur toutes les tendances (maintenant et il y a 12 mois)
    let mentions = 0;
    let mentionsAvant = 0;
    let vues = 0;
    let interactions = 0;
    for (const t of trends) {
      const a = audience(t);
      const avant = audience(t, t.courbe.length - 13);
      mentions += a.mentions;
      mentionsAvant += avant.mentions;
      vues += a.vues;
      interactions += a.interactions;
    }
    return {
      marqueurs,
      chiffres: {
        evolution: Math.round(
          ((mentions - mentionsAvant) / mentionsAvant) * 100,
        ),
        vues,
        interactions,
      },
    };
  }, [parPays, trends]);

  // Villes lumineuses : rouges dans les pays les plus actifs, blanches ailleurs
  const pointsVilles = useMemo<PointLumineux[]>(() => {
    const max = Math.max(...[...parPays.values()].map((l) => l.length), 1);
    return VILLES.map(([pays, , lat, lng]) => {
      const n = parPays.get(pays)?.length ?? 0;
      const chaud = n / max > 0.55;
      return {
        lat,
        lng,
        couleur: chaud
          ? ([0.55, 0.78, 1] as [number, number, number])
          : n
            ? ([0.85, 0.9, 1] as [number, number, number])
            : ([0.5, 0.58, 0.72] as [number, number, number]),
        taille: n ? 8 + (n / max) * 10 : 5,
      };
    });
  }, [parPays]);

  // Pays atteints au mois affiché : les points ne sont recalculés que
  // lorsqu'un nouveau pays est touché, pas à chaque mois
  const atteintsCle = useMemo(() => {
    if (!trend) return '';
    return emergences(trend)
      .filter((x) => x.mois <= mois)
      .map((x) => x.pays)
      .join(',');
  }, [trend, mois]);
  const pointsVoyage = useMemo<PointLumineux[] | null>(() => {
    if (!trend) return null;
    const atteints = new Set(atteintsCle.split(','));
    return VILLES.map(([pays, , lat, lng]) => ({
      lat,
      lng,
      couleur: atteints.has(pays) ? [0.6, 0.8, 1] : [0.3, 0.42, 0.66],
      taille: atteints.has(pays) ? 12 : 3.5,
    }));
  }, [trend, atteintsCle]);

  const voyage = useMemo(() => {
    if (!trend) return null;
    const e = emergences(trend);
    const actifs = e.filter((x) => x.mois <= mois);
    const recent = actifs[actifs.length - 1];
    const origine = PAYS[trend.pays[0]];
    const arcs: ArcGlobe[] = origine
      ? actifs.slice(1).map((x) => ({
          cle: `${trend.id}-${x.pays}`,
          de: origine,
          vers: PAYS[x.pays],
          couleur: [0.6, 0.8, 1],
        }))
      : [];
    return {
      arcs,
      emergences: e,
      zones: zonesGlobe(trend, mois),
      marqueurs: [
        // Les autres tendances restent sur le globe, en retrait : un clic
        // passe directement à leur voyage
        ...marqueurs
          .filter((m) => m.id !== trend.id)
          .map((m) => ({ ...m, taille: 'petit' as const, discret: true })),
        ...actifs.map((x, i): MarqueurGlobe => ({
          id: `v-${x.pays}`,
          lat: PAYS[x.pays].lat,
          lng: PAYS[x.pays].lng,
          couleur: 'vert',
          taille: i === 0 ? 'grand' : 'moyen',
          titre: PAYS[x.pays].nom,
          detail: `${i === 0 ? 'Origine' : 'Arrivée'} : ${moisCourt(x.mois)}`,
        })),
      ],
      recent,
    };
  }, [trend, mois, marqueurs]);

  const origine = trend ? PAYS[trend.pays[0]] : undefined;
  const vue = origine
    ? { lat: origine.lat - 4, lng: origine.lng - 12, distance: 3.3 }
    : {
        lat: 26,
        lng: exploration ? 40 : 28,
        distance: exploration ? 3.6 : 3.25,
      };

  return (
    <section className="relative h-[100svh] min-h-[680px] overflow-hidden">
      <div className="absolute inset-0">
        <Globe
          marqueurs={voyage ? voyage.marqueurs : marqueurs}
          zones={voyage?.zones ?? []}
          points={pointsVoyage ?? pointsVilles}
          arcs={voyage?.arcs ?? AUCUN_ARC}
          intro
          onPoint={
            trend
              ? undefined
              : (i) => {
                  const pays = VILLES[i]?.[0];
                  if (pays) ouvrirPays(pays);
                }
          }
          etiquette={
            voyage?.recent && trend
              ? {
                  marqueurId: `v-${voyage.recent.pays}`,
                  titre: trend.nom,
                  sousTitre: `${voyage.recent.pays === trend.pays[0] ? 'Émergence' : 'Arrivée'} : ${PAYS[voyage.recent.pays].nom}`,
                }
              : undefined
          }
          vue={vue}
          decalage={
            trend
              ? { x: 0.2, y: 0.04 }
              : exploration
                ? { x: 0, y: 0.02 }
                : { x: 0.24, y: 0.17 }
          }
          rotationAuto={!trend}
          zoomMolette={exploration}
          commandes={exploration}
          interactif={exploration || !tactile}
          onMarqueur={(id) => {
            if (!id.startsWith('v-') && id !== trendId) ouvrirTendance(id);
          }}
        />
      </div>
      {/* Mot géant et lumière du bas, ajoutés au globe (fusion « écran ») */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%]"
        style={{
          background:
            'radial-gradient(ellipse 55% 70% at 50% 115%, rgb(63 140 255 / 0.5), rgb(30 80 170 / 0.15) 50%, transparent 78%)',
        }}
      />
      <span
        aria-hidden="true"
        className={`mot-geant pointer-events-none absolute -right-[1vw] -bottom-[2vw] text-[13vw] transition-opacity duration-700 ${exploration || trend ? 'opacity-0' : 'opacity-55'}`}
      >
        Tendances
      </span>
      {/* Fondu vers le bas de page */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b from-transparent to-espace" />

      {/* Fondu sombre derrière le texte, pour la lisibilité */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 w-full bg-gradient-to-b from-espace/90 via-espace/60 to-transparent sm:w-[62%] sm:bg-gradient-to-r sm:from-espace sm:via-espace/70 transition-opacity duration-700 ${
          exploration ? 'opacity-0' : 'opacity-100'
        }`}
      />
      {/* Texte d'accroche */}
      <div
        className={`pointer-events-none absolute inset-0 mx-auto flex max-w-[1680px] flex-col justify-center px-6 transition-all duration-700 lg:px-16 ${
          exploration ? '-translate-x-10 opacity-0' : 'opacity-100'
        }`}
        aria-hidden={exploration}
      >
        <div className="pointer-events-auto max-w-[640px] pt-10 glisse-gauche sm:pt-16 [@media(min-height:880px)]:pt-24">
          <h1 className="text-[36px] leading-[1.05] font-medium tracking-[-0.035em] text-balance sm:text-[56px]">
            Les tendances, <span className="accent">en un regard</span>
          </h1>
          <p className="mt-7 max-w-[480px] [@media(min-height:880px)]:mt-9 text-[19px] leading-[1.7] text-texte/80">
            Insights consommateurs : ce qui monte, où, et quelle création
            proposer.
          </p>
          {/* 3 portes d'entrée, selon ce que vient faire l'utilisateur */}
          <p className="mt-9 text-[14px] font-medium text-brume [@media(min-height:880px)]:mt-12">
            Je viens pour…
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-2.5">
            <Link
              href="/recherche"
              tabIndex={exploration ? -1 : 0}
              className="group carte-vivante projecteur rounded-2xl p-4 carte-bleue transition-transform hover:scale-[1.03]"
            >
              <IconeLoupe className="h-5 w-5" />
              <p className="mt-3 text-[14px] leading-tight font-medium sm:text-[16px]">
                Répondre à un brief client
              </p>
              <p className="mt-1 hidden text-[13.5px] leading-snug sm:block text-white/75">
                L’insight en 5 secondes
              </p>
            </Link>
            <Link
              href="/suivies"
              tabIndex={exploration ? -1 : 0}
              className="group carte-vivante projecteur rounded-2xl p-4 transition-colors verre-fonce hover:bg-white/15"
            >
              <IconeSignet className="h-5 w-5 text-lueur" />
              <p className="mt-3 text-[14px] leading-tight sm:text-[16px]">
                Mes tendances
              </p>
              <p className="mt-1 hidden text-[13.5px] leading-snug sm:block text-texte/85">
                {suivies.length} suivie{suivies.length > 1 ? 's' : ''}
              </p>
            </Link>
            <button
              type="button"
              onClick={() => setExploration(true)}
              tabIndex={exploration ? -1 : 0}
              className="group carte-vivante projecteur rounded-2xl p-4 text-left transition-colors verre-fonce hover:bg-white/15"
            >
              <IconeGlobe className="h-5 w-5 text-[#5accff]" />
              <p className="mt-3 flex items-center gap-1.5 text-[14px] leading-tight sm:text-[16px]">
                Explorer le globe
                <IconeFleche className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </p>
              <p className="mt-1 hidden text-[13.5px] leading-snug sm:block text-texte/85">
                Où ça naît, où ça va
              </p>
            </button>
          </div>

          <dl className="mt-10 flex divide-x divide-white/15 [@media(min-height:880px)]:mt-16">
            <Chiffre
              icone={<IconeHausse className="h-6 w-6" />}
              valeur={`${chiffres.evolution >= 0 ? '+' : ''}${chiffres.evolution} %`}
              libelle="Mentions (12 mois)"
            />
            <Chiffre
              icone={<IconePersonnes className="h-6 w-6" />}
              valeur={compact(chiffres.vues)}
              libelle="Vues"
            />
            <Chiffre
              icone={<IconeCouches className="h-6 w-6" />}
              valeur={compact(chiffres.interactions)}
              libelle="Interactions"
            />
          </dl>
          <p className="mt-8 text-sm leading-relaxed text-brume [@media(min-height:880px)]:mt-10">
            {trends.length} tendances · {parPays.size} pays · audience simulée
          </p>
        </div>
      </div>

      {/* Mode exploration, sans tendance choisie */}
      {exploration && !trend && (
        <div className="absolute top-28 left-6 z-20 flex flex-col gap-3 lg:left-16 glisse-gauche">
          <button
            type="button"
            onClick={() => setExploration(false)}
            className="inline-flex w-fit items-center gap-2 rounded-full py-2.5 pr-5 pl-3 text-sm verre-fonce hover:bg-white/10"
          >
            <IconeChevronG className="h-4 w-4" /> Retour
          </button>
          <div className="max-w-xs rounded-3xl p-5 text-sm verre-fonce">
            <p className="font-medium">Exploration libre</p>
            <ul className="mt-2 space-y-1.5 text-brume">
              <li>Glissez pour faire tourner la Terre</li>
              <li>Molette ou pincement pour zoomer</li>
              <li>
                Cliquez sur une photo pour voir la tendance naître et se
                propager
              </li>
            </ul>
            <p className="mt-4 flex items-center gap-4 text-[13px] text-brume">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose" />
                Points chauds
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-white" />
                Signaux
              </span>
            </p>
          </div>
        </div>
      )}

      {/* Voyage dans le temps */}
      {trend && voyage && pays && (
        <PanneauVoyage
          trend={trend}
          pays={pays}
          ordre={ordre}
          position={position}
          voisine={voisine}
          vitesse={vitesse}
          setVitesse={setVitesse}
          mois={mois}
          setMois={(m) => {
            setLecture(false);
            setMois(m);
          }}
          lecture={lecture}
          basculerLecture={() => {
            if (!lecture && mois >= dernier) setMois(0);
            setLecture((l) => !l);
          }}
          emergencesPays={voyage.emergences}
          choisir={(t) => ouvrirTendance(t.id)}
          fermer={fermerVoyage}
        />
      )}
    </section>
  );
}

function PanneauVoyage({
  trend,
  pays,
  ordre,
  position,
  voisine,
  vitesse,
  setVitesse,
  mois,
  setMois,
  lecture,
  basculerLecture,
  emergencesPays,
  choisir,
  fermer,
}: {
  trend: Trend;
  pays: string;
  ordre: Trend[];
  position: number;
  voisine: (sens: 1 | -1) => void;
  vitesse: Vitesse;
  setVitesse: (v: Vitesse) => void;
  mois: number;
  setMois: (m: number) => void;
  lecture: boolean;
  basculerLecture: () => void;
  emergencesPays: { pays: string; mois: number }[];
  choisir: (t: Trend) => void;
  fermer: () => void;
}) {
  const dernier = trend.courbe.length - 1;
  const etape = etapeAuMois(trend, mois);
  const points = useMemo(
    () =>
      trend.courbe.map((valeur, i) => ({
        libelle: String(annee(i)),
        valeur,
      })),
    [trend],
  );
  // La vignette de la tendance affichée reste visible dans le ruban
  const ruban = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ruban.current?.querySelector<HTMLElement>('[aria-current]');
    el?.scrollIntoView({
      block: 'nearest',
      inline: 'center',
      behavior: 'smooth',
    });
  }, [trend.id]);
  return (
    <aside
      aria-label={`Voyage dans le temps : ${trend.nom}`}
      className="verre defile absolute top-24 bottom-6 left-4 z-20 flex w-[min(460px,calc(100%-2rem))] flex-col gap-4 overflow-y-auto p-5 glisse-gauche lg:left-12 pile"
    >
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={fermer}
          className="inline-flex items-center gap-2 rounded-full py-2 pr-4 pl-2.5 text-sm ring-1 ring-white/10 hover:bg-white/10"
        >
          <IconeChevronG className="h-4 w-4" /> Retour au globe
        </button>
        <p className="surtitre">Voyage dans le temps</p>
      </div>

      {/* Navigation entre toutes les tendances */}
      <div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => voisine(-1)}
            aria-label="Tendance précédente"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full ring-1 ring-white/15 transition-colors hover:bg-white/10"
          >
            <IconeChevronG className="h-4 w-4" />
          </button>
          <p className="min-w-0 flex-1 text-center text-sm text-brume tabular-nums">
            Tendance {position + 1} / {ordre.length}
            <span className="hidden sm:inline"> · ← → pour passer</span>
          </p>
          <button
            type="button"
            onClick={() => voisine(1)}
            aria-label="Tendance suivante"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full ring-1 ring-white/15 transition-colors hover:bg-white/10"
          >
            <IconeChevronG className="h-4 w-4 rotate-180" />
          </button>
        </div>
        <div
          ref={ruban}
          className="rail mt-3 flex gap-2 overflow-x-auto pb-1"
          aria-label="Toutes les tendances"
        >
          {ordre.map((t) => {
            const actif = t.id === trend.id;
            const src = photo(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => choisir(t)}
                aria-current={actif ? 'true' : undefined}
                aria-label={t.nom}
                title={t.nom}
                className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl transition-all duration-300 ${
                  actif
                    ? 'ring-2 ring-lueur'
                    : 'opacity-60 ring-1 ring-white/10 hover:opacity-100'
                }`}
              >
                {src && (
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div key={trend.id} className="flex items-center gap-4 fondu">
        <Illustration id={trend.id} nom={trend.nom} className="h-16 w-16" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[26px] leading-tight">{trend.nom}</p>
          <div className="mt-1 flex items-center gap-2">
            <BadgeEtat etat={etat(trend.score)} />
            <Variation valeur={variation(trend)} />
            <span className="truncate text-[13px] text-brume">
              {PAYS[pays]?.nom}
            </span>
          </div>
        </div>
      </div>

      {/* Lecteur */}
      <div className="tuile p-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={basculerLecture}
            aria-label={lecture ? 'Pause' : 'Lecture'}
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lueur text-espace transition-transform hover:scale-105"
          >
            {lecture ? (
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                className="ml-0.5 h-5 w-5"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M7 4.5v15l13-7.5z" />
              </svg>
            )}
          </button>
          <div className="min-w-0">
            <p
              className="text-[28px] leading-none tabular-nums"
              aria-live="polite"
            >
              {moisLong(mois)}
            </p>
            <p className="mt-1.5 text-sm text-lueur">
              {CYCLE[etape]} · indice {trend.courbe[mois]}
            </p>
          </div>
        </div>
        <label className="mt-4 block">
          <span className="sr-only">Mois</span>
          <input
            type="range"
            min={0}
            max={dernier}
            value={mois}
            onChange={(e) => setMois(Number(e.target.value))}
            className="curseur-temps w-full"
            style={
              {
                '--avance': `${(mois / dernier) * 100}%`,
              } as React.CSSProperties
            }
          />
        </label>
        <div className="mt-1 flex justify-between text-[13px] text-brume">
          <span>{moisCourt(0)}</span>
          <span>{moisCourt(dernier)}</span>
        </div>
        <div
          className="mt-3 flex items-center gap-2"
          role="group"
          aria-label="Vitesse de lecture"
        >
          <span className="text-[13px] text-brume">Vitesse</span>
          {VITESSES.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVitesse(v.id)}
              aria-pressed={vitesse === v.id}
              className={`rounded-full px-3 py-1 text-[13px] tabular-nums transition-colors ${
                vitesse === v.id
                  ? 'bg-white text-espace'
                  : 'ring-1 ring-white/15 hover:bg-white/10'
              }`}
            >
              {v.libelle}
            </button>
          ))}
        </div>
      </div>

      <div className="tuile px-4 pt-4 pb-2">
        <p className="text-[15px]">Intérêt de recherche</p>
        <div className="mt-3">
          <CourbeLumineuse
            libelle={`Intérêt pour ${trend.nom} de 2021 à 2026`}
            points={points}
            min={0}
            max={100}
            hauteur={110}
            etiquettesX={6}
            selection={mois}
            onSelection={setMois}
            formatBulle={(p) => {
              const i = points.indexOf(p as (typeof points)[number]);
              return `${moisCourt(i >= 0 ? i : mois)}\nIndice ${p.valeur}`;
            }}
          />
        </div>
      </div>

      {/* Propagation pays par pays */}
      <div className="tuile p-4">
        <p className="text-[15px]">Propagation</p>
        <ol className="mt-3 space-y-1">
          {emergencesPays.map((e, i) => {
            const atteint = e.mois <= mois;
            return (
              <li key={e.pays}>
                <button
                  type="button"
                  onClick={() => setMois(e.mois)}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm transition-colors hover:bg-white/[0.06]"
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full transition-all ${
                      atteint ? 'bg-lueur' : 'bg-white/20'
                    }`}
                  />
                  <span className={atteint ? 'text-texte' : 'text-texte/85'}>
                    {PAYS[e.pays]?.nom}
                    {i === 0 && (
                      <span className="ml-2 text-[13px] text-lueur">
                        origine
                      </span>
                    )}
                  </span>
                  <span className="ml-auto text-[13px] text-brume tabular-nums">
                    {moisCourt(e.mois)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <Link
        href={`/tendance/${trend.id}`}
        className="group inline-flex items-center justify-center gap-3 rounded-full bg-white py-3 text-[15px] font-medium text-espace transition-transform hover:scale-[1.02]"
      >
        Ouvrir la fiche
        <IconeFleche className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </aside>
  );
}

function Chiffre({
  icone,
  valeur,
  libelle,
}: {
  icone: React.ReactNode;
  valeur: string;
  libelle: string;
}) {
  return (
    <div className="flex flex-col px-4 first:pl-1 sm:px-7">
      <dt className="sr-only">{libelle}</dt>
      <span aria-hidden="true" className="text-texte/85">
        {icone}
      </span>
      <dd className="mt-3 text-[24px] leading-none font-light whitespace-nowrap tabular-nums sm:mt-4 sm:text-[28px]">
        <Compteur texte={valeur} />
      </dd>
      <span aria-hidden="true" className="mt-2 text-sm text-texte/85">
        {libelle}
      </span>
    </div>
  );
}
