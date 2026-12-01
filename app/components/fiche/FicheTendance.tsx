'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import CourbeLumineuse from '@/app/components/CourbeLumineuse';
import Explication from '@/app/components/Explication';
import Compteur from '@/app/components/Compteur';
import { lire, OPPORTUNITES } from '@/lib/lecture';
import { photo } from '@/lib/photos';
import BoutonPdf from '@/app/components/BoutonPdf';
import MonAvis from '@/app/components/MonAvis';
import OutilsGivaudan from '@/app/components/OutilsGivaudan';
import Globe, {
  type ArcGlobe,
  type MarqueurGlobe,
  type PointLumineux,
} from '@/app/components/Globe';
import Illustration from '@/app/components/Illustration';
import { SourceDonnees } from '@/app/components/ui';
import {
  IconeBarres,
  IconeBase,
  IconeCalendrier,
  IconeChevronB,
  IconeChevronD,
  IconeChevronG,
  IconeCible,
  IconeEtiquette,
  IconeEtincelle,
  IconeFeuille,
  IconeFleche,
  IconeGlobe,
  IconeHausse,
  IconeInfo,
  IconeLien,
  IconePoints,
  IconePouls,
  IconeRepere,
  IconeSignet,
} from '@/app/components/icones';
import type { Proposition } from '@/lib/catalogue';
import {
  type Combinaison,
  combinaisons,
  type Priorite,
} from '@/lib/combinaisons';
import { type ProchainMarche, prochainsMarches } from '@/lib/marche';
import {
  audience,
  compact,
  CYCLE,
  emergences,
  etapeAuMois,
  etapeCycle,
  intensiteRegion,
  libelleMois,
  MARCHES,
  type Marche,
  moisLong,
  paysActifs,
  serieInteret,
  seriePrix,
  statsPrix,
  type Ton,
  zonesGlobe,
} from '@/lib/indicateurs';
import { ETATS, etat, METIERS, type Trend, variation } from '@/lib/modele';
import { nomPays, PAYS, REGIONS } from '@/lib/pays';
import { type Producteur, type Ressource, ressource } from '@/lib/ressources';
import { VILLES } from '@/lib/villes';
import { useSuivies } from '@/lib/suivi';

type Onglet =
  'apercu' | 'ressources' | 'combinaisons' | 'prix' | 'historique' | 'impact';

const ONGLETS: { id: Onglet; libelle: string }[] = [
  { id: 'apercu', libelle: 'Aperçu' },
  { id: 'ressources', libelle: 'Ressources' },
  { id: 'combinaisons', libelle: 'Combinaisons' },
  { id: 'prix', libelle: 'Prix' },
  { id: 'historique', libelle: 'Historique' },
  { id: 'impact', libelle: 'Analyse' },
];

const BADGE_CYCLE = [
  'Tendance émergente',
  'Tendance en croissance',
  'Tendance mature',
  'Tendance en déclin',
];

const COULEUR_TON: Record<Ton, string> = {
  bon: 'text-lueur',
  moyen: 'text-ambre',
  mauvais: 'text-alerte',
};

const VERT: [number, number, number] = [0.6, 0.8, 1];
const AMBRE: [number, number, number] = [0.75, 0.86, 1];
const CYAN: [number, number, number] = [0.35, 0.8, 1];
const BLANC: [number, number, number] = [0.75, 0.82, 0.95];

const capitaliser = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const annee = (i: number) => new Date(2021, 11 + i, 1).getFullYear();
/** « Janv. 2022 » pour le mois i de la courbe. */
const moisCourt = (i: number) => `${libelleMois(i)}. ${annee(i)}`;
const nomCourt = (t: Trend) => t.nom.split(' :')[0];

/**
 * Fiche d'une tendance : maquettes P2 (aperçu), P4 (prix), P5 (historique),
 * plus « Ressources » (où trouver la matière) et « Combinaisons ».
 */
export default function FicheTendance({
  trend,
  proposition,
  toutes,
  analyse = null,
}: {
  trend: Trend;
  proposition: Proposition;
  /** Toutes les tendances (pour les combinaisons et le prochain marché) */
  toutes: Trend[];
  /** Dernière analyse enregistrée (équipe Data ou IA) */
  analyse?: AnalyseEnregistree | null;
}) {
  const [onglet, setOnglet] = useState<Onglet>('apercu');
  const dernierMois = trend.courbe.length - 1;
  const [mois, setMois] = useState(() => emergences(trend)[0]?.mois ?? 0);
  const [region, setRegion] = useState(PAYS[trend.pays[0]]?.region ?? 'monde');
  const [focus, setFocus] = useState<string | null>(null);

  const origine = PAYS[trend.pays[0]];
  const historique = onglet === 'historique';
  const source = useMemo(() => ressource(trend.id), [trend.id]);
  const [priorite, setPriorite] = useState<Priorite>('innover');
  const combos = useMemo(
    () => combinaisons(trend, toutes, 4, priorite),
    [trend, toutes, priorite],
  );
  const prochains = useMemo(
    () => prochainsMarches(trend, toutes),
    [trend, toutes],
  );

  // Ouvre l'onglet demandé dans l'adresse (#prix, #ressources…)
  useEffect(() => {
    const h = window.location.hash.slice(1) as Onglet;
    if (ONGLETS.some((o) => o.id === h)) setOnglet(h);
  }, []);
  const choisir = (o: Onglet) => {
    setOnglet(o);
    setFocus(null);
    window.history.replaceState(null, '', o === 'apercu' ? ' ' : `#${o}`);
  };
  // Flèches gauche / droite : onglet précédent / suivant (hors champ de saisie)
  useEffect(() => {
    const fleches = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (
        (e.target as HTMLElement | null)?.closest?.(
          'input, textarea, select, [role="dialog"]',
        )
      )
        return;
      const i = ONGLETS.findIndex((o) => o.id === onglet);
      const n = ONGLETS.length;
      choisir(ONGLETS[(i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n].id);
    };
    window.addEventListener('keydown', fleches);
    return () => window.removeEventListener('keydown', fleches);
  });
  // Échap ferme l'onglet ouvert et revient à l'aperçu
  useEffect(() => {
    if (onglet === 'apercu') return;
    const fermer = (e: KeyboardEvent) => {
      if (e.key === 'Escape') choisir('apercu');
    };
    window.addEventListener('keydown', fermer);
    return () => window.removeEventListener('keydown', fermer);
  });

  // Ce que montre le globe selon l'onglet
  const scene = useMemo(() => {
    const vert = (historique ? paysActifs(trend, mois) : trend.pays).filter(
      (p) => PAYS[p],
    );
    let marqueurs: MarqueurGlobe[] = vert.map((p, i) => ({
      id: p,
      lat: PAYS[p].lat,
      lng: PAYS[p].lng,
      couleur: 'vert',
      taille: i === 0 ? 'grand' : 'moyen',
      titre: PAYS[p].nom,
      detail: `${i === 0 ? "Pays d'origine" : 'La tendance y monte'} · cliquez pour remonter le temps`,
    }));
    let arcs: ArcGlobe[] = [];
    const couleurs = new Map<string, [number, number, number]>();
    vert.forEach((p) => couleurs.set(p, VERT));

    if (onglet === 'ressources' && source && origine) {
      // Producteurs en ambre, avec un flux vers le marché d'origine
      marqueurs = source.producteurs
        .filter((p) => PAYS[p.pays])
        .map((p, i) => ({
          id: `src-${p.pays}`,
          lat: PAYS[p.pays].lat,
          lng: PAYS[p.pays].lng,
          couleur: 'ambre',
          taille: i === 0 ? 'grand' : 'moyen',
          titre: `${PAYS[p.pays].nom} · ${p.part} %`,
          detail: p.regions,
        }));
      arcs = source.producteurs
        .filter((p) => PAYS[p.pays] && p.pays !== trend.pays[0])
        .map((p) => ({
          cle: `src-${p.pays}`,
          de: PAYS[p.pays],
          vers: origine,
          couleur: AMBRE,
        }));
      couleurs.clear();
      source.producteurs.forEach((p) => couleurs.set(p.pays, AMBRE));
    } else if (onglet === 'combinaisons' && origine) {
      // Arcs vers l'origine de chaque tendance associée
      const partenaires = combos
        .map((c) => ({ c, o: PAYS[c.partenaire.pays[0]] }))
        .filter((x) => x.o);
      marqueurs = [
        ...marqueurs.slice(0, 1),
        ...partenaires
          .filter((x) => x.c.partenaire.pays[0] !== trend.pays[0])
          .map(({ c, o }) => ({
            id: `cmb-${c.partenaire.id}`,
            lat: o.lat + 0.6,
            lng: o.lng + 0.6,
            couleur: 'blanc' as const,
            taille: 'moyen' as const,
            titre: c.partenaire.nom,
            detail: `Compatibilité ${c.compatibilite} %`,
          })),
      ];
      arcs = partenaires
        .filter((x) => x.c.partenaire.pays[0] !== trend.pays[0])
        .map(({ c, o }) => ({
          cle: `cmb-${c.partenaire.id}`,
          de: origine,
          vers: o,
          couleur: CYAN,
        }));
      partenaires.forEach(({ c }) =>
        c.partenaire.pays.forEach((p) => {
          if (!couleurs.has(p)) couleurs.set(p, CYAN);
        }),
      );
    } else if (onglet === 'apercu' && origine && prochains[0]) {
      // Prochain marché probable : point bleu pulsé + arc depuis l'origine
      const pm = prochains[0];
      const cible = PAYS[pm.pays];
      if (cible) {
        marqueurs = [
          ...marqueurs,
          {
            id: `next-${pm.pays}`,
            lat: cible.lat,
            lng: cible.lng,
            couleur: 'prochain',
            taille: 'grand',
            titre: `Prochain marché : ${cible.nom}`,
            detail: `${pm.probabilite} % · dans ${pm.delaiMin} à ${pm.delaiMax} mois`,
          },
        ];
        arcs = [
          {
            cle: `next-${pm.pays}`,
            de: origine,
            vers: cible,
            couleur: CYAN,
          },
        ];
        couleurs.set(pm.pays, CYAN);
      }
    } else if (historique && origine) {
      // Propagation : un arc de l'origine vers chaque pays déjà atteint
      arcs = vert.slice(1).map((p) => ({
        cle: `hist-${p}`,
        de: origine,
        vers: PAYS[p],
        couleur: VERT,
      }));
    }

    // Toutes les villes : allumées si leur pays compte, sinon discrètes
    const points: PointLumineux[] = VILLES.map(([pays, , lat, lng]) => {
      const c = couleurs.get(pays);
      return { lat, lng, couleur: c ?? BLANC, taille: c ? 11 : 4.5 };
    });
    return { marqueurs, arcs, points };
  }, [trend, historique, mois, onglet, source, combos, origine, prochains]);

  const zones = useMemo(
    () =>
      onglet === 'ressources'
        ? []
        : zonesGlobe(trend, historique ? mois : undefined),
    [trend, historique, mois, onglet],
  );

  const vueRegion = REGIONS[region] ?? REGIONS.monde;
  const principal = source?.producteurs[0];
  const cible = focus ? PAYS[focus] : undefined;
  const vue = historique
    ? { lat: vueRegion.lat, lng: vueRegion.lng, distance: 4.1 }
    : cible
      ? { lat: cible.lat - 4, lng: cible.lng - 12, distance: 3.1 }
      : onglet === 'ressources' && principal && PAYS[principal.pays]
        ? {
            lat: PAYS[principal.pays].lat - 4,
            lng: PAYS[principal.pays].lng - 14,
            distance: 3.6,
          }
        : onglet === 'combinaisons'
          ? {
              lat: (origine?.lat ?? 30) - 4,
              lng: (origine?.lng ?? 0) - 24,
              distance: 4.2,
            }
          : {
              lat: (origine?.lat ?? 30) - 4,
              lng: (origine?.lng ?? 0) - 14,
              distance: onglet === 'apercu' ? 3.05 : 3.4,
            };
  const decalage = historique
    ? { x: 0.01, y: -0.07 }
    : onglet === 'apercu'
      ? { x: 0.2, y: 0.1 }
      : { x: 0.24, y: 0.06 };

  const forceEmergence =
    trend.evolution >= 80
      ? 'forte'
      : trend.evolution >= 60
        ? 'modérée'
        : 'faible';

  return (
    <div className="fiche-globe relative min-h-[100svh] overflow-x-clip lg:h-[100svh] lg:min-h-[640px] lg:overflow-hidden">
      {/* Globe en fond */}
      <div className="relative h-[62svh] lg:absolute lg:inset-0 lg:h-auto">
        <Globe
          afficherIndice={false}
          marqueurs={scene.marqueurs}
          zones={zones}
          points={scene.points}
          arcs={scene.arcs}
          vue={vue}
          decalage={decalage}
          rotationAuto={false}
          zoomMolette
          commandes={!historique}
          onMarqueur={(code) => {
            if (code.startsWith('src-')) {
              setFocus(code.slice(4));
              return;
            }
            if (code.startsWith('cmb-') || code.startsWith('next-')) return;
            const e = emergences(trend).find((x) => x.pays === code);
            if (e) setMois(e.mois);
            if (PAYS[code]) setRegion(PAYS[code].region);
            choisir('historique');
          }}
          onPoint={(i) => {
            const pays = VILLES[i]?.[0];
            if (!pays || !trend.pays.includes(pays)) return;
            const e = emergences(trend).find((x) => x.pays === pays);
            if (e) setMois(e.mois);
            setRegion(PAYS[pays]?.region ?? 'monde');
            choisir('historique');
          }}
          etiquette={
            onglet === 'apercu'
              ? {
                  marqueurId: trend.pays[0],
                  titre: nomCourt(trend),
                  sousTitre: `Émergence ${forceEmergence}`,
                }
              : undefined
          }
        />
      </div>

      {/* Légende */}
      {!historique && (
        <div className="absolute right-24 bottom-6 z-10 hidden items-center gap-6 rounded-[1.4rem] px-7 py-4 verre-fonce [@media(min-width:1024px)_and_(min-height:860px)]:flex">
          {onglet === 'ressources' ? (
            <>
              <span className="flex items-center gap-2 text-sm">
                <span className="h-2.5 w-2.5 rounded-full bg-ambre" />
                Pays producteurs
              </span>
              <span className="text-sm text-brume">
                Flux vers {origine?.nom}
              </span>
            </>
          ) : onglet === 'combinaisons' ? (
            <span className="flex items-center gap-2 text-sm">
              <span className="h-2.5 w-2.5 rounded-full bg-[#5accff]" />
              Marchés des tendances associées
            </span>
          ) : (
            <>
              <span className="text-sm">Intensité de la tendance</span>
              <span className="flex w-44 flex-col gap-1.5">
                <span className="h-2 rounded-full bg-gradient-to-r from-white/25 via-lueur/60 to-lueur" />
                <span className="flex justify-between text-[13px] text-brume">
                  <span>Faible</span>
                  <span>Élevée</span>
                </span>
              </span>
            </>
          )}
        </div>
      )}

      {/* Barre d'icônes à gauche */}
      <nav
        aria-label="Vues rapides"
        className="absolute top-1/2 left-5 z-20 hidden -translate-y-1/2 flex-col gap-3 rounded-full p-2 lg:flex verre-fonce xl:left-8"
      >
        {(
          [
            ['apercu', 'Aperçu', IconeGlobe],
            ['ressources', 'Où trouver la matière', IconeRepere],
            ['combinaisons', 'Combinaisons', IconeLien],
            ['historique', 'Historique', IconeBarres],
          ] as const
        ).map(([id, libelle, Icone]) => (
          <button
            key={id}
            type="button"
            title={libelle}
            aria-label={libelle}
            aria-pressed={onglet === id}
            onClick={() => choisir(id)}
            className={`group relative grid h-14 w-14 place-items-center rounded-full transition-colors ${
              onglet === id
                ? 'bg-white/[0.16] text-texte'
                : 'text-texte/85 hover:bg-white/10 hover:text-texte'
            }`}
          >
            <Icone className="h-6 w-6" />
            <span className="pointer-events-none absolute left-16 rounded-full px-3 py-1.5 text-sm whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 verre-fonce">
              {libelle}
            </span>
          </button>
        ))}
      </nav>

      {historique ? (
        <VueHistorique
          trend={trend}
          mois={mois}
          setMois={setMois}
          region={region}
          setRegion={setRegion}
          onglets={<BarreOnglets actif={onglet} choisir={choisir} compacte />}
          dernierMois={dernierMois}
          choisir={choisir}
        />
      ) : (
        <div className="relative z-10 mx-auto flex max-w-[1680px] flex-col gap-6 px-4 pb-10 lg:absolute lg:inset-0 lg:flex-row lg:items-start lg:gap-5 lg:px-0 lg:pt-[92px] lg:pr-6 lg:pb-5 lg:pl-[112px] xl:pl-[132px]">
          {onglet === 'apercu' ? (
            <>
              <PanneauPrincipal
                trend={trend}
                proposition={proposition}
                choisir={choisir}
                onglets={
                  <BarreOnglets actif={onglet} choisir={choisir} compacte />
                }
              />
              <div className="defile pile flex w-full min-w-0 flex-col gap-4 lg:mt-1 lg:max-h-full lg:max-w-[660px] lg:flex-1 lg:overflow-y-auto lg:pb-2">
                <BlocDecision
                  trend={trend}
                  proposition={proposition}
                  analyse={analyse}
                  combo={combos[0]}
                  prochain={prochains[0]}
                  choisir={choisir}
                />
              </div>
            </>
          ) : (
            <div className="flex w-full min-w-0 flex-col lg:max-h-full lg:w-[620px] xl:w-[680px]">
              <section
                key={onglet}
                className="verre defile flex max-h-full flex-col overflow-y-auto p-6 glisse-gauche"
              >
                {/* Rappel de la tendance + fermeture */}
                <div className="mb-4 flex items-center gap-3">
                  <Illustration
                    id={trend.id}
                    nom={trend.nom}
                    className="h-11 w-11"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[22px] leading-tight">
                      {nomCourt(trend)}
                    </p>
                    <p className="text-[13px] text-texte/85">
                      {trend.categories.map(capitaliser).join(' · ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => choisir('apercu')}
                    aria-label="Fermer et revenir à l'aperçu"
                    title="Fermer (Échap)"
                    className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/[0.06] py-2 pr-4 pl-3 text-sm text-texte/85 ring-1 ring-white/10 transition-colors hover:bg-white/15 hover:text-texte"
                  >
                    <span className="text-lg leading-none">×</span> Fermer
                  </button>
                </div>
                <BarreOnglets actif={onglet} choisir={choisir} />
                <div className="mt-6">
                  {onglet === 'ressources' && (
                    <OngletRessources
                      trend={trend}
                      proposition={proposition}
                      source={source}
                      focus={focus}
                      setFocus={setFocus}
                    />
                  )}
                  {onglet === 'combinaisons' && (
                    <OngletCombinaisons
                      trend={trend}
                      combos={combos}
                      priorite={priorite}
                      setPriorite={setPriorite}
                    />
                  )}
                  {onglet === 'prix' && (
                    <OngletPrix trend={trend} proposition={proposition} />
                  )}
                  {onglet === 'impact' && (
                    <OngletImpact trend={trend} analyse={analyse} />
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Onglets                                                              */
/* ------------------------------------------------------------------ */

function BarreOnglets({
  actif,
  choisir,
  compacte = false,
}: {
  actif: Onglet;
  choisir: (o: Onglet) => void;
  compacte?: boolean;
}) {
  return (
    <div
      role="tablist"
      aria-label="Vues de la tendance"
      className="flex w-full shrink-0 gap-1 overflow-x-auto rounded-full bg-white/[0.06] p-1.5 ring-1 ring-white/[0.06]"
    >
      {ONGLETS.map((o) => (
        <button
          key={o.id}
          role="tab"
          type="button"
          aria-selected={actif === o.id}
          onClick={() => choisir(o.id)}
          className={`flex-1 rounded-full whitespace-nowrap transition-all ${
            compacte ? 'px-2.5 py-2.5 text-[14px]' : 'px-3 py-3 text-[14.5px]'
          } ${
            actif === o.id
              ? 'bg-white/90 font-medium text-espace shadow-[0_4px_18px_-4px_rgb(255_255_255/0.5)]'
              : 'text-texte/80 hover:bg-white/[0.06] hover:text-texte'
          }`}
        >
          {o.libelle}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Panneau principal (maquette P2)                                     */
/* ------------------------------------------------------------------ */

function PanneauPrincipal({
  trend,
  choisir,
  onglets,
}: {
  trend: Trend;
  proposition: Proposition;
  choisir: (o: Onglet) => void;
  /** Onglets de la fiche, sous l'en-tête comme dans les autres vues. */
  onglets: React.ReactNode;
}) {
  const [periode, setPeriode] = useState<'3M' | '6M' | '12M' | '5A'>('12M');
  const a = audience(trend);
  const etape = etapeCycle(trend);
  const e = etat(trend.score);
  const serie = serieInteret(trend, periode);

  return (
    <section
      aria-label={`Tendance ${trend.nom}`}
      className="verre defile flex w-full shrink-0 flex-col gap-3 overflow-y-auto p-5 pile lg:max-h-full lg:w-[500px] xl:w-[560px] 2xl:w-[600px] glisse-gauche"
    >
      <EnTeteTendance
        trend={trend}
        badge={BADGE_CYCLE[etape]}
        choisir={choisir}
      />
      {onglets}

      {/* Audience (simulée : l'équipe Data ne mesure pas les réseaux sociaux) */}
      <dl
        title="Audience simulée à partir du score (lib/indicateurs.ts)"
        className="tuile relative grid grid-cols-2 gap-y-4 px-1 pt-4 pb-7 sm:grid-cols-4"
      >
        <span className="absolute right-4 bottom-2 text-[11.5px] text-brume">
          Audience simulée
        </span>
        <Indicateur
          libelle="Mentions"
          valeur={compact(a.mentions)}
          variation={a.varMentions}
        />
        <Indicateur
          libelle="Vues"
          valeur={compact(a.vues)}
          variation={a.varVues}
        />
        <Indicateur
          libelle="Interactions"
          valeur={compact(a.interactions)}
          variation={a.varInteractions}
        />
        <Indicateur
          libelle="Pays actifs"
          valeur={String(a.pays)}
          variation={a.varPays}
          enNombre
        />
      </dl>

      {/* Cycle de vie + score */}
      <div className="grid gap-3 sm:grid-cols-[1.45fr_1fr]">
        <div className="tuile px-5 py-4">
          <TitreTuile
            titre="Cycle de vie"
            aide="Étape déduite du score, de ses critères et de la variation depuis hier."
          />
          <FrisesCycle etape={etape} />
        </div>
        <div className="tuile flex flex-col items-center px-5 py-4">
          <TitreTuile
            titre="Score de durabilité"
            aide={`Moyenne de 3 critères calculés par l'équipe Data : évolution ${trend.evolution}, récurrence ${trend.recurrence}, diffusion ${trend.diffusion}. ${ETATS[e]}.`}
          />
          <Anneau score={trend.score} taille={100} />
          <span className="sr-only">
            {ETATS[e]}, variation depuis hier : {variation(trend) ?? 'nouvelle'}
          </span>
        </div>
      </div>

      {/* Évolution de l'intérêt */}
      <div className="tuile px-5 pt-4 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TitreTuile
            titre="Évolution de l'intérêt"
            aide="Intérêt de recherche mensuel, indice 0 à 100 (format Google Trends, simulé)."
          />
          <div
            className="flex rounded-full bg-white/[0.05] p-1"
            role="group"
            aria-label="Période"
          >
            {(['3M', '6M', '12M', '5A'] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={periode === p}
                onClick={() => setPeriode(p)}
                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                  periode === p
                    ? 'bg-white/[0.16] text-texte'
                    : 'text-brume hover:text-texte'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-2">
          <CourbeLumineuse
            libelle={`Intérêt pour ${trend.nom} sur ${periode}`}
            points={serie.map((p) => ({
              libelle: p.libelle,
              valeur: p.valeur,
            }))}
            min={Math.max(0, Math.min(...serie.map((p) => p.valeur)) - 12)}
            max={100}
            hauteur={112}
            etiquettesX={periode === '3M' ? 3 : 6}
            formatBulle={(p) => `${p.libelle}\nIndice ${p.valeur}`}
          />
        </div>
      </div>
    </section>
  );
}

const SOURCE_COURTE: Record<Trend['source'], string> = {
  api: 'Données Data · en direct',
  cache: 'Données Data · cache',
  simule: 'Simulé',
};

function EnTeteTendance({
  trend,
  badge,
  choisir,
  compact: estCompact = false,
}: {
  trend: Trend;
  badge?: string;
  choisir: (o: Onglet) => void;
  compact?: boolean;
}) {
  const { ids, basculer } = useSuivies();
  const suivie = ids.includes(trend.id);
  const [menu, setMenu] = useState(false);
  const zone = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const fermer = (e: MouseEvent) => {
      if (!zone.current?.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener('pointerdown', fermer);
    return () => window.removeEventListener('pointerdown', fermer);
  }, [menu]);

  const couverture = !estCompact && photo(trend.id);
  return (
    <>
      {/* Couverture photo + photo de profil qui la chevauche */}
      {couverture && (
        <div
          aria-hidden="true"
          className="relative -mx-5 -mt-5 -mb-16 h-44 overflow-hidden"
        >
          <img
            src={couverture}
            alt=""
            decoding="async"
            className="couverture h-full w-full object-cover"
          />
          <span className="absolute inset-0 bg-gradient-to-b from-[#141a26]/10 via-[#141a26]/45 to-[#141a26]" />
        </div>
      )}
      <header className="relative flex items-start gap-5 px-1 pt-1">
        <Illustration
          id={trend.id}
          nom={trend.nom}
          className={
            estCompact
              ? 'h-[80px] w-[80px]'
              : 'h-[92px] w-[92px] shadow-[0_14px_40px_-10px_rgb(0_0_0/0.9)] ring-4! ring-[#0a0f1a]!'
          }
        />
        <div className="min-w-0 flex-1 pt-1">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <h1 className="text-[36px] leading-none font-medium tracking-[-0.03em]">
              {nomCourt(trend)}
            </h1>
            {badge && <span className="pastille text-texte">{badge}</span>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {trend.categories.map((c) => (
              <span key={c} className="pastille text-texte/90">
                {capitaliser(c)}
              </span>
            ))}
            {/* D'où viennent les chiffres (API Data en direct, cache, simulé) */}
            <span
              title={
                trend.sources.length
                  ? `Sources : ${trend.sources.join(', ')}`
                  : undefined
              }
              className={`rounded-full px-3 py-1 text-[12.5px] whitespace-nowrap ${
                trend.source === 'simule'
                  ? 'text-brume ring-1 ring-white/15'
                  : 'contour text-texte'
              }`}
            >
              {SOURCE_COURTE[trend.source]}
            </span>
          </div>
        </div>
        <div ref={zone} className="relative">
          <button
            type="button"
            aria-label="Actions"
            aria-expanded={menu}
            onClick={() => setMenu((m) => !m)}
            className="grid h-10 w-10 place-items-center rounded-full text-texte/80 hover:bg-white/10"
          >
            <IconePoints className="h-6 w-6" />
          </button>
          {menu && (
            <div className="absolute top-11 right-0 z-30 w-64 overflow-hidden rounded-2xl p-1.5 verre-fonce monte">
              <button
                type="button"
                onClick={() => {
                  basculer(trend.id);
                  setMenu(false);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-white/10"
              >
                <IconeSignet
                  plein={suivie}
                  className={`h-4 w-4 ${suivie ? 'text-lueur' : ''}`}
                />
                {suivie
                  ? 'Retirer de mes tendances'
                  : 'Ajouter à mes tendances'}
              </button>
              <Link
                href={`/tendance/${trend.id}/piste`}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-white/10"
              >
                <IconeFleche className="h-4 w-4 text-lueur" /> Proposer en
                co-création
              </Link>
              <button
                type="button"
                onClick={() => {
                  choisir('impact');
                  setMenu(false);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-white/10"
              >
                <IconeCible className="h-4 w-4" /> Pourquoi la suivre ?
              </button>
            </div>
          )}
        </div>
      </header>
    </>
  );
}

function Indicateur({
  libelle,
  valeur,
  variation: v,
  enNombre = false,
}: {
  libelle: string;
  valeur: string;
  variation: number | null;
  enNombre?: boolean;
}) {
  return (
    <div className="flex flex-col border-white/10 px-4 sm:border-l sm:first:border-l-0">
      <dt className="text-[14px] text-texte/80">{libelle}</dt>
      <dd className="mt-1.5 text-[28px] leading-none font-light whitespace-nowrap tabular-nums">
        <Compteur texte={valeur} />
      </dd>
      {v !== null && (
        <dd
          className={`mt-2 text-[15px] tabular-nums ${v >= 0 ? 'text-lueur' : 'text-alerte'}`}
        >
          {v >= 0 ? '↑ +' : '↓ −'}
          {Math.abs(v)}
          {enNombre ? '' : ' %'}
        </dd>
      )}
    </div>
  );
}

function TitreTuile({ titre, aide }: { titre: string; aide?: string }) {
  return (
    <h2 className="flex items-center gap-2 text-[17px] font-normal whitespace-nowrap">
      {titre}
      {aide && (
        <span className="group relative inline-flex">
          <button
            type="button"
            aria-label={`À propos : ${titre}`}
            className="text-texte/85 hover:text-texte"
          >
            <IconeInfo className="h-[18px] w-[18px]" />
          </button>
          <span
            role="tooltip"
            className="pointer-events-none absolute top-7 left-1/2 z-30 w-64 -translate-x-1/2 rounded-xl p-3 text-[13px] leading-snug text-texte/90 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 verre-fonce"
          >
            {aide}
          </span>
        </span>
      )}
    </h2>
  );
}

function FrisesCycle({
  etape,
  compacte = false,
}: {
  etape: number;
  compacte?: boolean;
}) {
  return (
    <ol className={`relative grid grid-cols-4 ${compacte ? 'mt-5' : 'mt-6'}`}>
      {/* Trait de fond et trait parcouru */}
      <span className="absolute top-[9px] right-[12.5%] left-[12.5%] h-[3px] rounded-full bg-white/15" />
      <span
        className="absolute top-[9px] left-[12.5%] h-[3px] rounded-full bg-lueur transition-all duration-700"
        style={{ width: `${(etape / 3) * 75}%` }}
      />
      {CYCLE.map((nom, i) => (
        <li key={nom} className="relative flex flex-col items-center">
          <span
            className={`relative z-10 grid h-[21px] w-[21px] place-items-center rounded-full border-2 transition-all ${
              i === etape
                ? 'scale-[1.35] border-lueur bg-lueur/40'
                : i < etape
                  ? 'border-lueur bg-espace'
                  : 'border-white/40 bg-espace'
            }`}
          >
            {i === etape && (
              <span className="h-2.5 w-2.5 rounded-full bg-lueur" />
            )}
          </span>
          <span
            aria-current={i === etape ? 'step' : undefined}
            className={`mt-3 text-[12px] tracking-[-0.02em] ${i === etape ? 'font-medium text-texte' : 'text-texte/85'}`}
          >
            {nom}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Anneau({ score, taille = 112 }: { score: number; taille?: number }) {
  const rayon = 46;
  const tour = 2 * Math.PI * rayon;
  return (
    <div className="relative mt-3" style={{ width: taille, height: taille }}>
      <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
        {/* Disque sombre au centre, comme un cadran */}
        <circle cx="55" cy="55" r="41" fill="#04070d" />
        <circle
          cx="55"
          cy="55"
          r={rayon}
          fill="none"
          stroke="rgb(255 255 255 / 0.08)"
          strokeWidth="4"
        />
        <circle
          cx="55"
          cy="55"
          r={rayon}
          fill="none"
          stroke="#8cc2ff"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${(score / 100) * tour} ${tour}`}
          style={{ filter: 'drop-shadow(0 0 6px rgb(90 160 255 / 0.9))' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[36px] leading-none font-light tabular-nums">
          <Compteur texte={String(score)} />
        </span>
        <span className="mt-1 text-[13px] text-brume">/100</span>
      </div>
    </div>
  );
}

function EnTeteOnglet({
  icone,
  titre,
  sousTitre,
  action,
}: {
  icone: React.ReactNode;
  titre: string;
  sousTitre: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-4">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/[0.06] text-texte/85 ring-1 ring-white/[0.07]">
        {icone}
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[26px] leading-tight font-normal">{titre}</h2>
        <p className="mt-1 text-[15px] text-texte/85">{sousTitre}</p>
      </div>
      {action}
    </div>
  );
}

function Encadre({
  titre,
  icone = <IconeEtincelle className="h-6 w-6" />,
  children,
}: {
  titre: string;
  icone?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-4 rounded-[1.4rem] bg-white/[0.04] p-5 ring-1 ring-white/[0.08]">
      <span className="mt-0.5 text-texte">{icone}</span>
      <div>
        <p className="text-[17px]">{titre}</p>
        <div className="mt-1.5 text-[15px] leading-relaxed text-texte/80">
          {children}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Alternatives (maquette P3)                                          */
/* ------------------------------------------------------------------ */

const PRIORITES: { id: Priorite; libelle: string; aide: string }[] = [
  {
    id: 'innover',
    libelle: 'Innover',
    aide: 'Accords inédits, nouveaux moments de consommation',
  },
  {
    id: 'approvisionnement',
    libelle: "Sécuriser l'approvisionnement",
    aide: 'Associer une matière facile à trouver',
  },
  {
    id: 'cout',
    libelle: 'Réduire le coût',
    aide: 'Diluer une matière rare dans une matière abondante',
  },
];

const INDICE: Record<
  Priorite,
  [string, 'nouveaute' | 'approvisionnement' | 'economie']
> = {
  innover: ['Nouveauté', 'nouveaute'],
  approvisionnement: ['Dispo. matière', 'approvisionnement'],
  cout: ['Économie', 'economie'],
};

function OngletCombinaisons({
  trend,
  combos,
  priorite,
  setPriorite,
}: {
  trend: Trend;
  combos: Combinaison[];
  priorite: Priorite;
  setPriorite: (p: Priorite) => void;
}) {
  const meilleure = combos[0];
  return (
    <div className="space-y-5">
      <EnTeteOnglet
        icone={<IconeLien className="h-7 w-7" />}
        titre={`Créer du nouveau avec le ${nomCourt(trend).toLowerCase()}`}
        sousTitre="Deux tendances, un produit inédit."
      />

      {/* Ce que cherche le client */}
      <div>
        <div
          role="group"
          aria-label="Priorité"
          className="flex flex-wrap gap-1 rounded-full bg-white/[0.05] p-1 ring-1 ring-white/[0.06]"
        >
          {PRIORITES.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={priorite === p.id}
              onClick={() => setPriorite(p.id)}
              title={p.aide}
              className={`flex-1 rounded-full px-3 py-2 text-[13.5px] whitespace-nowrap transition-colors ${
                priorite === p.id
                  ? 'bg-white/90 text-espace'
                  : 'text-texte/90 hover:text-texte'
              }`}
            >
              {p.libelle}
            </button>
          ))}
        </div>
      </div>

      {combos.length ? (
        <ul className="space-y-3">
          {combos.map((c, i) => (
            <li
              key={c.partenaire.id}
              className="group rounded-[1.4rem] bg-white/[0.04] p-4 ring-1 ring-white/[0.07] transition-colors monte hover:bg-white/[0.07]"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-center gap-4">
                <div className="relative flex shrink-0 items-center">
                  <Illustration
                    id={trend.id}
                    nom={trend.nom}
                    className="h-14 w-14"
                  />
                  <span className="z-10 -mx-2.5 grid h-7 w-7 place-items-center rounded-full bg-lueur text-sm font-semibold text-espace">
                    +
                  </span>
                  <Illustration
                    id={c.partenaire.id}
                    nom={c.partenaire.nom}
                    className="h-14 w-14"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[18px] leading-tight">
                    {c.concept}
                  </p>
                  <p className="mt-0.5 truncate text-[13.5px] text-texte/85">
                    {nomCourt(trend)} × {c.partenaire.nom} · {METIERS[c.metier]}
                  </p>
                </div>
                <div className="hidden w-24 text-right sm:block">
                  <p className="text-[13px] text-texte/85">
                    {INDICE[priorite][0]}
                  </p>
                  <p className="text-[24px] leading-none text-lueur tabular-nums">
                    {c[INDICE[priorite][1]]} %
                  </p>
                </div>
              </div>

              {/* Ce qui est nouveau, en une ligne ; la matière en info-bulle */}
              <p
                className="mt-3 flex items-start gap-2 text-[15px] leading-snug"
                title={`Avantage matière : ${c.avantageMatiere}`}
              >
                <IconeEtincelle className="mt-0.5 h-4 w-4 shrink-0 text-lueur" />
                <span className="first-letter:uppercase">{c.innovation}</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="pastille text-[13px] text-texte/90">
                  {c.moment}
                </span>
                <Link
                  href={`/tendance/${c.partenaire.id}`}
                  className="inline-flex items-center gap-1.5 text-[13px] text-brume transition-colors hover:text-texte"
                >
                  Voir {c.partenaire.nom}
                  <IconeFleche className="h-3.5 w-3.5" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-brume">
          Aucune tendance assez compatible pour l&apos;instant.
        </p>
      )}
      {meilleure && (
        <Encadre titre="Notre suggestion">
          <strong className="font-medium text-texte">
            {meilleure.concept}
          </strong>
          <div className="mt-3">
            <OutilsGivaudan sujet={meilleure.concept} compact />
          </div>
        </Encadre>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bloc « Décision » : l'essentiel en 5 secondes (retour du jury)      */
/* ------------------------------------------------------------------ */

export interface AnalyseEnregistree {
  recommandation: string;
  explication: string;
  modele: string;
}

function BlocDecision({
  trend,
  proposition: p,
  analyse,
  combo,
  prochain,
  choisir,
}: {
  trend: Trend;
  proposition: Proposition;
  analyse: AnalyseEnregistree | null;
  combo: Combinaison | undefined;
  prochain: ProchainMarche | undefined;
  choisir: (o: Onglet) => void;
}) {
  const l = lire(trend, analyse?.recommandation);
  const existant = !!p.auCatalogue;
  const delai = existant ? 1 : Math.max(4, p.delaiMois);
  // Arôme du catalogue, sinon celui à développer (équipe Data), sinon une association
  const brut =
    p.auCatalogue?.nom ??
    p.aDevelopper?.nom ??
    combo?.concept ??
    'une création dédiée';
  // « Arôme yuzu » → « l’arôme yuzu », pour une phrase naturelle
  const solution = /^[A-ZÉ]/.test(brut)
    ? `${/^[AEIOUÉ]/.test(brut) ? 'l’' : 'la '}${brut.charAt(0).toLowerCase()}${brut.slice(1)}`
    : brut;
  const marche = prochain
    ? `${nomPays(prochain.pays)} dans ${prochain.delaiMin} à ${prochain.delaiMax} mois`
    : null;

  // Ce que nous ferions, à notre place (une suggestion, pas une consigne)
  const action =
    l.opportunite === 'favorable'
      ? `Présenter ${solution} en co-création client${existant ? ' dès ce mois-ci' : ` (≈ ${delai} mois de développement)`}${marche ? `, en visant ${marche}` : ''}.`
      : l.opportunite === 'a-confirmer'
        ? `Préparer ${solution} sans engager de budget, et revoir le signal dans 3 mois${marche ? ` (arrivée possible : ${marche})` : ''}.`
        : combo
          ? `Ne pas la porter seule : elle peut encore servir en association, par exemple ${combo.concept.toLowerCase()}.`
          : 'Ne pas la porter seule : laisser la place aux tendances qui montent.';

  const ton =
    l.opportunite === 'favorable'
      ? 'text-white'
      : l.opportunite === 'passee'
        ? 'text-[#ffd0ca]'
        : 'text-white';

  return (
    <section
      aria-label="L'essentiel"
      className="verre verre-vedette p-5 glisse-droite 2xl:p-6"
    >
      <p className="surtitre">Notre lecture</p>
      <p
        className={`mt-2 text-[28px] leading-[1.1] font-medium tracking-[-0.03em] 2xl:text-[32px] ${ton}`}
      >
        {OPPORTUNITES[l.opportunite].titre}
      </p>
      <p className="mt-1.5 text-[14px] text-brume">
        {l.raison}
        {l.parData && ' Avis de l’équipe Data inclus.'}
      </p>

      {/* Où se situe la tendance dans le temps */}
      <div className="mt-9 2xl:mt-10">
        <div className="relative h-2 rounded-full bg-white/20">
          <span
            className="absolute inset-y-0 rounded-full bg-white/55"
            style={{
              left: `${l.fenetre[0] * 100}%`,
              width: `${(l.fenetre[1] - l.fenetre[0]) * 100}%`,
            }}
          />
          <span
            className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#2f6be0] bg-white shadow-[0_0_16px_rgb(255_255_255/0.8)]"
            style={{ left: `${l.position * 100}%` }}
          />
          <span
            className="absolute -top-7 -translate-x-1/2 text-[12px] font-medium whitespace-nowrap"
            style={{ left: `${Math.min(88, Math.max(12, l.position * 100))}%` }}
          >
            Aujourd’hui
          </span>
        </div>
        <div className="mt-2 grid grid-cols-4 text-[12px] text-brume">
          {CYCLE.map((c) => (
            <span key={c} className="text-center">
              {c}
            </span>
          ))}
        </div>
        <p className="mt-1 text-center text-[12px] text-brume">
          Zone claire : la fenêtre pour créer et lancer
        </p>
      </div>

      {/* Ce que nous ferions */}
      <button
        type="button"
        onClick={() => choisir(existant ? 'ressources' : 'combinaisons')}
        className="tuile mt-5 block w-full p-4 text-left transition-colors hover:bg-white/[0.07]"
      >
        <p className="text-[13px] text-brume">À notre place, nous…</p>
        <p className="mt-1 text-[16px] leading-snug">{action}</p>
        <p className="mt-2 text-[13px] text-lueur">Voir la solution →</p>
      </button>

      {/* Et vous ? */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 tuile">
        <span className="text-[14px]">Et vous ?</span>
        <MonAvis trendId={trend.id} nom={nomCourt(trend)} compacte />
      </div>

      <div className="mt-4">
        <BoutonPdf
          donnees={{
            trend,
            proposition: p,
            lecture: l,
            action,
            combo,
            prochain,
            ressource: ressource(trend.id),
          }}
        />
      </div>
      <div className="mt-3">
        <OutilsGivaudan sujet={nomCourt(trend)} compact />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Prix (maquette P4)                                                  */
/* ------------------------------------------------------------------ */

function OngletPrix({
  trend,
  proposition,
}: {
  trend: Trend;
  proposition: Proposition;
}) {
  const [marche, setMarche] = useState<Marche>('global');
  const matiere =
    proposition.auCatalogue ?? proposition.alternatives[0]?.arome ?? null;
  const serie = seriePrix(trend, matiere, marche);
  const s = statsPrix(serie);
  const valeurs = serie.map((p) => p.valeur);
  const bas = Math.floor((Math.min(...valeurs) * 0.9) / 1000) * 1000;
  const haut = Math.ceil((Math.max(...valeurs) * 1.06) / 1000) * 1000;
  const pas = Math.max(1000, Math.round((haut - bas) / 5 / 1000) * 1000);
  const graduations = Array.from(
    { length: Math.floor((haut - bas) / pas) + 1 },
    (_, i) => bas + i * pas,
  );
  const usd = (v: number) => `${v.toLocaleString('fr-FR')} USD / t`;

  return (
    <div className="space-y-5">
      <EnTeteOnglet
        icone={<IconeBase className="h-7 w-7" />}
        titre={`Évolution du prix du ${nomCourt(trend)}`}
        sousTitre="USD par tonne"
        action={
          <label className="relative flex items-center gap-2 rounded-full py-2.5 pr-9 pl-4 text-[14px] verre-fonce">
            <IconeGlobe className="h-4 w-4 text-texte/80" />
            <span className="sr-only">Marché</span>
            <select
              value={marche}
              onChange={(e) => setMarche(e.target.value as Marche)}
              className="cursor-pointer appearance-none bg-transparent focus:outline-none"
            >
              {Object.entries(MARCHES).map(([id, m]) => (
                <option key={id} value={id} className="bg-nuit">
                  {m.nom}
                </option>
              ))}
            </select>
            <IconeChevronB className="pointer-events-none absolute right-3 h-4 w-4 text-texte/85" />
          </label>
        }
      />

      <div className="tuile relative px-3 pt-6 pb-2">
        <div className="absolute top-3 right-4 z-10 rounded-xl px-4 py-2 text-right verre-fonce">
          <p className="text-[17px] tabular-nums">{usd(s.actuel)}</p>
          <p
            className={`text-[14px] ${s.evol12 >= 0 ? 'text-lueur' : 'text-alerte'}`}
          >
            {s.evol12 >= 0 ? '↑ +' : '↓ −'}
            {Math.abs(s.evol12)} %{' '}
            <span className="text-texte/85">(12 mois)</span>
          </p>
        </div>
        <CourbeLumineuse
          libelle={`Prix du ${trend.nom} sur 12 mois`}
          points={serie.map((p) => ({ libelle: p.libelle, valeur: p.valeur }))}
          min={bas}
          max={haut}
          graduations={graduations}
          formatY={(v) => v.toLocaleString('fr-FR')}
          formatBulle={(p) => `${p.libelle}\n${usd(p.valeur)}`}
          etiquettesX={12}
          hauteur={250}
        />
      </div>

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          icone={<IconeEtiquette className="h-6 w-6" />}
          libelle="Prix actuel"
          valeur={usd(s.actuel)}
        />
        <Stat
          icone={<IconeHausse className="h-6 w-6" />}
          libelle="Évolution 12 mois"
          valeur={`${s.evol12 >= 0 ? '+' : ''}${s.evol12} %`}
          ton={s.evol12 >= 0 ? 'bon' : 'mauvais'}
        />
        <Stat
          icone={<IconeCalendrier className="h-6 w-6" />}
          libelle="Évolution 3 mois"
          valeur={`${s.evol3 >= 0 ? '+' : ''}${s.evol3} %`}
          ton={s.evol3 >= 0 ? 'bon' : 'mauvais'}
        />
        <Stat
          icone={<IconePouls className="h-6 w-6" />}
          libelle="Volatilité"
          valeur={s.volatilite[0]}
          ton={s.volatilite[1]}
        />
      </ul>

      <p className="text-[13px] text-brume">
        Prix {s.evol12 >= 0 ? 'en hausse' : 'en baisse'} de{' '}
        {s.evol12 >= 0 ? '+' : ''}
        {s.evol12} % sur 12 mois · données simulées
      </p>
    </div>
  );
}

function Stat({
  icone,
  libelle,
  valeur,
  ton,
}: {
  icone: React.ReactNode;
  libelle: string;
  valeur: string;
  ton?: Ton;
}) {
  return (
    <li className="flex items-center gap-3 rounded-[1.2rem] bg-white/[0.045] px-4 py-3.5 ring-1 ring-white/[0.07]">
      <span className="text-texte/80">{icone}</span>
      <span className="min-w-0">
        <span className="block text-[13px] text-texte/90">{libelle}</span>
        <span
          className={`block text-[18px] whitespace-nowrap tabular-nums ${ton ? COULEUR_TON[ton] : ''}`}
        >
          {valeur}
        </span>
      </span>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Ressources                                                          */
/* ------------------------------------------------------------------ */

const DISPO_SOURCE: Record<Producteur['disponibilite'], [string, Ton]> = {
  elevee: ['Élevée', 'bon'],
  moderee: ['Modérée', 'moyen'],
  faible: ['Faible', 'mauvais'],
};

function OngletRessources({
  trend,
  proposition: p,
  source,
  focus,
  setFocus,
}: {
  trend: Trend;
  proposition: Proposition;
  source: Ressource | null;
  focus: string | null;
  setFocus: (pays: string | null) => void;
}) {
  return (
    <div className="space-y-5">
      <EnTeteOnglet
        icone={<IconeRepere className="h-7 w-7" />}
        titre="Où trouver la matière première"
        sousTitre={
          source
            ? `${source.matiere} · cliquez sur un pays pour le voir sur le globe`
            : 'Origines à compléter par les achats'
        }
      />

      {source && (
        <ol className="space-y-2.5">
          {source.producteurs.map((pr, i) => {
            const [dispo, ton] = DISPO_SOURCE[pr.disponibilite];
            const actif = focus === pr.pays;
            return (
              <li
                key={pr.pays}
                className="monte"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <button
                  type="button"
                  onClick={() => setFocus(actif ? null : pr.pays)}
                  aria-pressed={actif}
                  className={`w-full rounded-[1.3rem] p-4 text-left ring-1 transition-colors ${
                    actif
                      ? 'bg-ambre/[0.12] ring-ambre/40'
                      : 'bg-white/[0.04] ring-white/[0.07] hover:bg-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ambre/15 text-sm font-medium text-ambre tabular-nums">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[17px] leading-tight">
                        {nomPays(pr.pays)}
                      </p>
                      <p className="truncate text-[13px] text-texte/85">
                        {pr.regions}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[22px] leading-none tabular-nums">
                        {pr.part} %
                      </p>
                      <p className="text-[13.5px] text-texte/85">
                        de l&apos;offre
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 rounded-full bg-white/10">
                    <div
                      className="h-1.5 rounded-full bg-ambre"
                      style={{ width: `${pr.part}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
                    <span className="text-texte/85">
                      Récolte : <span className="text-texte">{pr.saison}</span>
                    </span>
                    <span className="text-texte/85">
                      Disponibilité :{' '}
                      <span className={COULEUR_TON[ton]}>{dispo}</span>
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <div className="rounded-[1.4rem] bg-white/[0.04] p-5 ring-1 ring-white/[0.08]">
        <p className="text-[15px] text-texte/90">
          Chez Givaudan
          <span className="ml-2 text-[13px] text-brume">
            {p.source === 'data'
              ? "· recommandation de l'équipe Data (API), catalogue simulé"
              : '· calcul du site, catalogue simulé'}
          </span>
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-sm ${p.auCatalogue ? 'bg-lueur/15 text-lueur' : 'bg-ambre/15 text-ambre'}`}
          >
            {p.auCatalogue
              ? 'Au catalogue'
              : p.aDevelopper
                ? 'À développer'
                : 'À créer'}
          </span>
          <span className="text-[17px]">
            {p.auCatalogue
              ? p.source === 'site'
                ? `${p.auCatalogue.nom} · réf. ${p.auCatalogue.ref}`
                : p.auCatalogue.nom
              : (p.aDevelopper?.nom ?? 'Aucun arôme existant')}
          </span>
          <span className="ml-auto text-sm">
            Délai : environ <strong>{p.delaiMois} mois</strong>
          </span>
        </div>
        {(p.auCatalogue ?? p.aDevelopper) && (
          <p className="mt-2 text-[14px] text-texte/90">
            Risque : {(p.auCatalogue ?? p.aDevelopper)?.risque}
          </p>
        )}
        {p.sousTension && (
          <p className="mt-3 rounded-xl bg-ambre/10 px-4 py-2 text-sm text-ambre ring-1 ring-ambre/30">
            Matière sous tension : privilégier une alternative
            {p.alternatives[0] ? ` (${p.alternatives[0].arome.nom})` : ''}.
          </p>
        )}
        {p.recommandationIa && (
          <p className="mt-3 text-[14px] text-texte/90">
            <span aria-hidden="true" className="text-lueur">
              ✦{' '}
            </span>
            {p.recommandationIa}
            <span className="mt-1 block text-[12.5px] text-brume">
              Rédigé par l&apos;IA de l&apos;équipe Data (qwen2.5:7b).
            </span>
          </p>
        )}
        <div className="mt-4">
          <OutilsGivaudan sujet={source?.matiere ?? nomCourt(trend)} />
        </div>
      </div>

      <Link
        href={`/tendance/${trend.id}/piste`}
        className="group inline-flex items-center gap-3 rounded-full bg-white py-3.5 pr-5 pl-7 font-medium text-espace shadow-[0_10px_40px_-10px_rgb(255_255_255/0.5)] transition-transform hover:scale-[1.02]"
      >
        Proposer en co-création
        <IconeFleche className="h-5 w-5 transition-transform group-hover:translate-x-1" />
      </Link>
      <p className="text-[13px] text-brume">
        Parts et régions simulées, à confirmer avec les achats.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Impact : pourquoi suivre la tendance (score, IA, sources)           */
/* ------------------------------------------------------------------ */

function OngletImpact({
  trend,
  analyse,
}: {
  trend: Trend;
  analyse: AnalyseEnregistree | null;
}) {
  const { ids, basculer } = useSuivies();
  const suivie = ids.includes(trend.id);
  const q = encodeURIComponent(nomCourt(trend).replace(/[«»]/g, ''));
  const sources = [
    {
      titre: 'Intérêt de recherche sur 5 ans',
      site: 'Google Trends',
      url: `https://trends.google.com/trends/explore?date=today%205-y&q=${q}`,
    },
    {
      titre: 'Articles de presse récents',
      site: 'Google News',
      url: `https://news.google.com/search?q=${q}&hl=fr`,
    },
    {
      titre: 'Discussions des consommateurs',
      site: 'Reddit',
      url: `https://www.reddit.com/search/?q=${q}`,
    },
  ];
  const criteres = [
    {
      nom: 'Évolution',
      valeur: trend.evolution,
      aide: 'La courbe monte-t-elle sur 12 mois ?',
    },
    {
      nom: 'Récurrence',
      valeur: trend.recurrence,
      aide: 'Revient-elle chaque année, ou une seule fois ?',
    },
    {
      nom: 'Diffusion',
      valeur: trend.diffusion,
      aide: 'Combien de sources et de médias en parlent ?',
    },
  ];
  return (
    <div className="space-y-5">
      <EnTeteOnglet
        icone={<IconeCible className="h-7 w-7" />}
        titre="Pourquoi la suivre ?"
        sousTitre={`Score ${trend.score}/100 · ${ETATS[etat(trend.score)].toLowerCase()}`}
        action={
          <button
            type="button"
            onClick={() => basculer(trend.id)}
            aria-pressed={suivie}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm transition-colors ${
              suivie
                ? 'bg-lueur/15 text-lueur ring-1 ring-lueur/40'
                : 'bg-white text-espace hover:bg-white/90'
            }`}
          >
            <IconeSignet plein={suivie} className="h-4 w-4" />
            {suivie ? 'Dans mes tendances' : 'Ajouter à mes tendances'}
          </button>
        }
      />
      <SourceDonnees trend={trend} />
      <dl className="space-y-4 rounded-[1.4rem] bg-white/[0.04] p-5 ring-1 ring-white/[0.08]">
        {criteres.map((c) => (
          <div key={c.nom}>
            <div className="flex justify-between text-[15px]">
              <dt title={c.aide}>{c.nom}</dt>
              <dd className="tabular-nums">{c.valeur}/100</dd>
            </div>
            <div className="mt-2 h-2 rounded-full bg-white/10">
              <div
                className="h-2 rounded-full bg-lueur transition-all duration-700"
                style={{ width: `${c.valeur}%` }}
              />
            </div>
          </div>
        ))}
      </dl>
      <Encadre titre="Avis de l'IA">
        <Explication trendId={trend.id} initiale={analyse} />
      </Encadre>
      <div>
        <h3 className="mb-2 text-[15px] text-texte/90">Sources à consulter</h3>
        <ul className="divide-y divide-white/10 rounded-[1.4rem] bg-white/[0.04] px-5 ring-1 ring-white/[0.08]">
          {sources.map((s) => (
            <li key={s.site}>
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-4 py-3.5 hover:text-lueur"
              >
                <span>
                  <span className="block">{s.titre}</span>
                  <span className="text-[13px] text-brume">
                    {s.site}, recherche en direct
                  </span>
                </span>
                <span aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Historique (maquette P5)                                            */
/* ------------------------------------------------------------------ */

function VueHistorique({
  trend,
  mois,
  setMois,
  region,
  setRegion,
  onglets,
  dernierMois,
  choisir,
}: {
  trend: Trend;
  choisir: (o: Onglet) => void;
  mois: number;
  setMois: (m: number) => void;
  region: string;
  setRegion: (r: string) => void;
  onglets: React.ReactNode;
  dernierMois: number;
}) {
  const a = audience(trend, mois);
  const etape = etapeAuMois(trend, mois);
  const intensite = intensiteRegion(trend, region, mois);
  const nomRegion = REGIONS[region]?.nom ?? 'Monde';
  const points = trend.courbe.map((v, i) => ({
    libelle: libelleMois(i, true),
    valeur: intensiteRegion(trend, region, i),
    mois: i,
  }));
  // Un jalon par an (janvier), plus le mois le plus récent
  const jalons = trend.courbe
    .map((_, i) => i)
    .filter((i) => i % 12 === 1 || i === dernierMois);
  const proche = jalons.reduce((a, b) =>
    Math.abs(b - mois) < Math.abs(a - mois) ? b : a,
  );
  const paysRegion = trend.pays.filter(
    (p) => region === 'monde' || PAYS[p]?.region === region,
  );
  const phrase = analyseHistorique(
    trend,
    mois,
    etape,
    nomRegion,
    paysRegion.map(nomPays),
  );

  return (
    <div className="relative z-10 mx-auto grid max-w-[1680px] gap-5 px-4 pb-8 lg:absolute lg:inset-0 lg:grid-cols-[minmax(0,640px)_1fr_minmax(0,420px)] lg:grid-rows-[1fr_auto] lg:px-8 lg:pt-[100px] lg:pb-6 lg:pl-[112px] xl:pl-[132px]">
      {/* Colonne gauche */}
      <section className="verre defile flex flex-col gap-4 overflow-y-auto p-6 glisse-gauche lg:row-span-1 pile">
        <EnTeteTendance trend={trend} choisir={choisir} compact />
        {onglets}

        <div className="tuile flex flex-wrap items-center gap-4 p-4">
          <button
            type="button"
            aria-label="Mois précédent"
            disabled={mois === 0}
            onClick={() => setMois(Math.max(0, mois - 1))}
            className="grid h-12 w-12 place-items-center rounded-full bg-white/[0.06] ring-1 ring-white/10 transition-colors hover:bg-white/15 disabled:opacity-30"
          >
            <IconeChevronG className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p
              className="text-[30px] leading-none whitespace-nowrap tabular-nums"
              aria-live="polite"
            >
              {moisLong(mois)}
            </p>
            <p className="mt-1.5 text-[14px] text-texte/85">
              Vue historique de la tendance
            </p>
          </div>
          <button
            type="button"
            aria-label="Mois suivant"
            disabled={mois === dernierMois}
            onClick={() => setMois(Math.min(dernierMois, mois + 1))}
            className="grid h-12 w-12 place-items-center rounded-full bg-white/[0.06] ring-1 ring-white/10 transition-colors hover:bg-white/15 disabled:opacity-30"
          >
            <IconeChevronD className="h-5 w-5" />
          </button>
          <label className="relative flex items-center gap-2 rounded-2xl py-3 pr-10 pl-4 text-[15px] ring-1 ring-white/10 verre-fonce">
            <IconeRepere className="h-5 w-5 text-texte/80" />
            <span className="sr-only">Région</span>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="cursor-pointer appearance-none bg-transparent focus:outline-none"
            >
              {Object.entries(REGIONS).map(([id, r]) => (
                <option key={id} value={id} className="bg-nuit">
                  {r.nom}
                </option>
              ))}
            </select>
            <IconeChevronB className="pointer-events-none absolute right-3.5 h-4 w-4 text-texte/85" />
          </label>
        </div>

        <dl className="tuile grid grid-cols-2 gap-y-4 px-2 py-5 sm:grid-cols-4">
          <Indicateur
            libelle="Mentions"
            valeur={compact(a.mentions)}
            variation={a.varMentions}
          />
          <Indicateur
            libelle="Vues"
            valeur={compact(a.vues)}
            variation={a.varVues}
          />
          <Indicateur
            libelle="Interactions"
            valeur={compact(a.interactions)}
            variation={a.varInteractions}
          />
          <Indicateur
            libelle="Pays actifs"
            valeur={String(a.pays)}
            variation={null}
          />
        </dl>

        <div className="tuile px-5 pt-5 pb-3">
          <TitreTuile
            titre={`Évolution de l'intérêt (${nomRegion})`}
            aide="Cliquez sur la courbe pour voyager dans le temps."
          />
          <div className="mt-6">
            <CourbeLumineuse
              libelle={`Intérêt pour ${trend.nom} en ${nomRegion}, de 2021 à 2026`}
              points={points}
              min={0}
              max={100}
              hauteur={150}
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
      </section>

      {/* Colonne centrale : le globe est en fond, on laisse la place */}
      <div aria-hidden="true" className="hidden lg:block" />

      {/* Colonne droite */}
      <aside className="flex flex-col gap-5 glisse-droite">
        <div className="verre p-6">
          <div className="flex items-start gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-lueur/[0.14] text-lueur ring-1 ring-lueur/20">
              <IconeFeuille className="h-8 w-8" />
            </span>
            <div>
              <TitreTuile
                titre="État de la tendance"
                aide="Étape lue sur la courbe d'intérêt du mois choisi."
              />
              <p className="mt-1 text-[38px] leading-none">{CYCLE[etape]}</p>
            </div>
          </div>
          <FrisesCycle etape={etape} compacte />
        </div>

        <div className="verre p-6">
          <TitreTuile
            titre={`Intensité en ${nomRegion} – ${moisCourt(mois)}`}
            aide="Intérêt du mois, pondéré selon que la tendance monte ou non dans la région."
          />
          <div className="mt-4 flex items-center gap-4">
            <span className="h-3.5 flex-1 rounded-full bg-white/10">
              <span
                className="block h-3.5 rounded-full bg-lueur transition-all duration-500"
                style={{ width: `${intensite}%` }}
              />
            </span>
            <span className="text-[19px] tabular-nums">{intensite} / 100</span>
          </div>
        </div>

        <div className="verre p-6">
          <p className="flex items-center gap-3 text-[22px]">
            <IconeCible className="h-7 w-7 text-lueur" /> Analyse
          </p>
          <p className="mt-3 text-[17px] leading-relaxed text-texte/85">
            {phrase}
          </p>
        </div>
      </aside>

      {/* Frise du cycle de vie */}
      <section
        aria-label="Évolution du cycle de vie"
        className="verre flex flex-col gap-6 px-8 py-6 monte lg:col-span-3 lg:flex-row lg:items-center"
      >
        <h2 className="text-[22px] font-normal whitespace-nowrap lg:w-64">
          Évolution du cycle de vie
        </h2>
        <ol
          className="relative grid flex-1"
          style={{
            gridTemplateColumns: `repeat(${jalons.length}, minmax(0, 1fr))`,
          }}
        >
          <span className="absolute top-[13px] right-[8%] left-[8%] h-[3px] rounded-full bg-white/15" />
          <span
            className="absolute top-[13px] left-[8%] h-[3px] rounded-full bg-lueur transition-all duration-700"
            style={{
              width: `${(Math.min(mois, dernierMois) / dernierMois) * 84}%`,
            }}
          />
          {jalons.map((j) => {
            const actif = j === proche;
            const e = etapeAuMois(trend, actif ? mois : j);
            return (
              <li key={j} className="relative flex justify-center">
                <button
                  type="button"
                  onClick={() => setMois(j)}
                  aria-current={actif ? 'step' : undefined}
                  className={`flex flex-col items-center rounded-2xl px-3 pb-2 transition-colors ${actif ? 'bg-lueur/[0.1] ring-1 ring-lueur/30' : 'hover:bg-white/5'}`}
                >
                  <span
                    className={`relative z-10 mt-1 grid h-[26px] w-[26px] place-items-center rounded-full border-2 bg-espace ${
                      actif
                        ? 'border-lueur'
                        : j <= mois
                          ? 'border-lueur'
                          : 'border-white/40'
                    }`}
                  >
                    {actif && (
                      <span className="h-3 w-3 rounded-full bg-lueur" />
                    )}
                  </span>
                  <span className="mt-2.5 text-[16px] tabular-nums">
                    {actif
                      ? moisCourt(mois)
                      : j === dernierMois
                        ? moisCourt(j)
                        : annee(j)}
                  </span>
                  <span
                    className={`text-[14px] ${actif ? 'text-lueur' : 'text-texte/85'}`}
                  >
                    {CYCLE[e]}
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

/** Phrase d'analyse du mois choisi (calculée, sans IA). */
function analyseHistorique(
  trend: Trend,
  mois: number,
  etape: number,
  nomRegion: string,
  pays: string[],
) {
  const c = trend.courbe;
  const pente = c[mois] - c[Math.max(0, mois - 6)];
  const quand = `En ${moisLong(mois).toLowerCase()}`;
  const nom = nomCourt(trend).toLowerCase();
  const etat = [
    'une tendance émergente',
    'une tendance en croissance',
    'une tendance mature',
    'une tendance en déclin',
  ][etape];
  const ou = nomRegion === 'Monde' ? 'dans le monde' : `en ${nomRegion}`;
  const portee = pays.length
    ? `, principalement portée par ${pays.slice(0, 2).join(' et ')}`
    : ', sans pays moteur dans la région';
  const suite =
    pente >= 8
      ? 'avec un intérêt en forte croissance'
      : pente <= -8
        ? 'avec un intérêt qui retombe'
        : c[mois] < 40
          ? 'avec un intérêt encore limité'
          : 'avec un intérêt stable';
  return `${quand}, le ${nom} était ${etat} ${ou}${portee}, ${suite}.`;
}
