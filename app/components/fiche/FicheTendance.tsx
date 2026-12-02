'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import CourbeLumineuse from '@/app/components/CourbeLumineuse';
import Explication from '@/app/components/Explication';
import { lire } from '@/lib/lecture';
import { photo } from '@/lib/photos';
import BoutonPdf from '@/app/components/BoutonPdf';
import OutilsGivaudan from '@/app/components/OutilsGivaudan';
import Globe, {
  type ArcGlobe,
  type MarqueurGlobe,
  type PointLumineux,
} from '@/app/components/Globe';
import Illustration from '@/app/components/Illustration';
import { BarreAction, LancerAccord } from '@/app/components/Lancer';
import {
  Diffusion,
  HeroDecision,
  NavFiches,
  ReponseAnalyse,
  ReponseCombos,
  ReponsePrix,
  ReponseRessources,
  Synthese,
} from '@/app/components/fiche/Revision';
import { SourceDonnees } from '@/app/components/ui';
import {
  IconeBase,
  IconeCalendrier,
  IconeChevronB,
  IconeCible,
  IconeEtiquette,
  IconeEtincelle,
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
  emergences,
  etapeCycle,
  MARCHES,
  type Marche,
  paysActifs,
  serieInteret,
  seriePrix,
  statsPrix,
  type Ton,
  zonesGlobe,
} from '@/lib/indicateurs';
import { ETATS, etat, METIERS, type Trend } from '@/lib/modele';
import { nomPays, PAYS, REGIONS } from '@/lib/pays';
import { type Producteur, type Ressource, ressource } from '@/lib/ressources';
import { VILLES } from '@/lib/villes';
import { useSuivies } from '@/lib/suivi';

type Onglet =
  'apercu' | 'ressources' | 'combinaisons' | 'prix' | 'historique' | 'impact';

const ONGLETS: { id: Onglet; libelle: string }[] = [
  { id: 'apercu', libelle: 'Aperçu' },
  { id: 'impact', libelle: 'Pourquoi' },
  { id: 'combinaisons', libelle: 'Accords' },
  { id: 'ressources', libelle: 'Matière' },
  { id: 'prix', libelle: 'Prix' },
  { id: 'historique', libelle: 'Diffusion' },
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
/** « Janv. 2022 » pour le mois i de la courbe. */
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
  const [mois, setMois] = useState(() => emergences(trend)[0]?.mois ?? 0);
  const [region, setRegion] = useState(PAYS[trend.pays[0]]?.region ?? 'monde');
  const [focus, setFocus] = useState<string | null>(null);
  const [grandEcran, setGrandEcran] = useState(true);
  useEffect(() => {
    setGrandEcran(window.matchMedia('(min-width: 1024px)').matches);
  }, []);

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
        e.shiftKey ||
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
  const vue = cible
    ? { lat: cible.lat - 4, lng: cible.lng - 12, distance: 2.6 }
    : historique
      ? { lat: vueRegion.lat - 4, lng: vueRegion.lng - 14, distance: 4.1 }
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
  const decalage =
    onglet === 'apercu' ? { x: 0.2, y: 0.1 } : { x: 0.24, y: 0.06 };
  const action = actionConseillee(
    trend,
    proposition,
    analyse,
    combos[0],
    prochains[0],
  );
  const barre = (
    <BarreAction
      trend={trend}
      recommandation={analyse?.recommandation}
      message={action}
    />
  );

  const forceEmergence =
    trend.evolution >= 80
      ? 'forte'
      : trend.evolution >= 60
        ? 'modérée'
        : 'faible';

  return (
    <div className="fiche-globe relative min-h-[100svh] overflow-x-clip lg:h-[100svh] lg:min-h-[640px] lg:overflow-hidden">
      {/* Globe en fond */}
      {/* Sur téléphone, le globe est un simple décor au-dessus de la fiche */}
      <div className="pointer-events-none relative h-[40svh] lg:pointer-events-auto lg:absolute lg:inset-0 lg:h-auto">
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
          commandes={grandEcran}
          interactif={grandEcran}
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

      {/* Précédente / suivante, sous la fiche */}
      <NavFiches trend={trend} toutes={toutes} />

      <div className="relative z-10 mx-auto flex max-w-[1680px] flex-col gap-6 px-4 pb-10 lg:absolute lg:inset-0 lg:flex-row lg:items-start lg:gap-5 lg:px-0 lg:pt-[92px] lg:pr-6 lg:pb-24 lg:pl-12">
        {onglet === 'apercu' ? (
          <PanneauPrincipal
            trend={trend}
            choisir={choisir}
            onglets={<BarreOnglets actif={onglet} choisir={choisir} compacte />}
            decision={
              <HeroDecision
                trend={trend}
                action={action}
                prochain={prochains[0]}
                recommandation={analyse?.recommandation}
              />
            }
            synthese={
              <Synthese
                trend={trend}
                proposition={proposition}
                combo={combos[0]}
                prochain={prochains[0]}
                choisir={choisir}
                setFocus={setFocus}
              />
            }
            barre={
              <>
                <BoutonPdf
                  donnees={{
                    trend,
                    proposition,
                    lecture: lire(trend, analyse?.recommandation),
                    action,
                    combo: combos[0],
                    prochain: prochains[0],
                    ressource: source,
                  }}
                />
                {barre}
              </>
            }
          />
        ) : (
          <div className="flex w-full min-w-0 flex-col lg:max-h-full lg:w-[600px] xl:w-[660px] 2xl:w-[700px]">
            <section
              key={onglet}
              className="verre defile flex max-h-full flex-col gap-3 overflow-y-auto p-5"
            >
              <EnTeteTendance
                trend={trend}
                badge={BADGE_CYCLE[etapeCycle(trend)]}
                choisir={choisir}
              />
              <BarreOnglets actif={onglet} choisir={choisir} compacte />
              <div className="mt-2">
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
                {onglet === 'historique' && (
                  <Diffusion
                    trend={trend}
                    mois={mois}
                    setMois={setMois}
                    focus={focus}
                    setFocus={setFocus}
                  />
                )}
              </div>
              {barre}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

/** Ce que nous ferions, à notre place (une suggestion, pas une consigne). */
function actionConseillee(
  trend: Trend,
  p: Proposition,
  analyse: AnalyseEnregistree | null,
  combo: Combinaison | undefined,
  prochain: ProchainMarche | undefined,
) {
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
  return l.opportunite === 'favorable'
    ? `Présenter ${solution} en co-création client${existant ? ' dès ce mois-ci' : ` (≈ ${delai} mois de développement)`}${marche ? `, en visant ${marche}` : ''}.`
    : l.opportunite === 'a-confirmer'
      ? `Préparer ${solution} sans engager de budget, et revoir le signal dans 3 mois${marche ? ` (arrivée possible : ${marche})` : ''}.`
      : combo
        ? `Ne pas la porter seule : elle peut encore servir en association, par exemple ${combo.concept.toLowerCase()}.`
        : 'Ne pas la porter seule : laisser la place aux tendances qui montent.';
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
  decision,
  synthese,
  barre,
}: {
  trend: Trend;
  choisir: (o: Onglet) => void;
  /** Onglets de la fiche, sous l'en-tête comme dans les autres vues. */
  onglets: React.ReactNode;
  /** La décision d'abord, puis les chiffres clés, puis l'action */
  decision: React.ReactNode;
  synthese: React.ReactNode;
  barre: React.ReactNode;
}) {
  const [periode, setPeriode] = useState<'3M' | '6M' | '12M' | '5A'>('12M');
  const etape = etapeCycle(trend);
  const serie = serieInteret(trend, periode);

  return (
    <section
      aria-label={`Tendance ${trend.nom}`}
      className="verre defile flex w-full shrink-0 flex-col gap-3 overflow-y-auto p-5 pile lg:max-h-full lg:w-[600px] xl:w-[660px] 2xl:w-[700px] glisse-gauche"
    >
      <EnTeteTendance
        trend={trend}
        badge={BADGE_CYCLE[etape]}
        choisir={choisir}
      />
      {onglets}
      {decision}
      {synthese}

      {/* Évolution de l'intérêt */}
      <div className="tuile px-5 pt-4 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TitreTuile
            titre="Évolution de l'intérêt"
            aide="Intérêt de recherche mensuel en France, indice 0 à 100 (Google Trends, collecté par l’équipe Data)."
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
      {barre}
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
          className="relative -mx-5 -mt-5 -mb-16 h-40 overflow-hidden"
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
        {estCompact && (
          <Illustration
            id={trend.id}
            nom={trend.nom}
            className="h-[80px] w-[80px]"
          />
        )}
        <div className="min-w-0 flex-1 pt-1">
          <h1 className="text-[46px] leading-none font-medium tracking-[-0.035em]">
            {nomCourt(trend)}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[14.5px] text-texte/75">
              {[badge, ...trend.categories.map(capitaliser)]
                .filter(Boolean)
                .join(' · ')}
            </span>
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
  return (
    <div className="space-y-5">
      <ReponseCombos trend={trend} combos={combos} />
      <EnTeteOnglet
        icone={<IconeLien className="h-7 w-7" />}
        titre="Toutes les pistes"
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
                <span className="ml-auto" />
                <Link
                  href={`/tendance/${c.partenaire.id}`}
                  className="inline-flex items-center gap-1.5 text-[13px] text-brume transition-colors hover:text-texte"
                >
                  Voir {c.partenaire.nom}
                  <IconeFleche className="h-3.5 w-3.5" />
                </Link>
                <LancerAccord trend={trend} combo={c} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-brume">
          Aucune tendance assez compatible pour l&apos;instant.
        </p>
      )}
    </div>
  );
}

export interface AnalyseEnregistree {
  recommandation: string;
  explication: string;
  modele: string;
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
      <ReponsePrix stats={s} format={usd} />
      <EnTeteOnglet
        icone={<IconeBase className="h-7 w-7" />}
        titre="Évolution du prix"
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
        {s.evol12} % sur 12 mois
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
      <ReponseRessources proposition={p} source={source} />
      <EnTeteOnglet
        icone={<IconeRepere className="h-7 w-7" />}
        titre="Les origines"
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
              ? "· recommandation de l'équipe Data"
              : '· calcul du site'}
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
        Parts et régions indicatives, à confirmer avec les Achats.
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
      <ReponseAnalyse trend={trend} />
      <EnTeteOnglet
        icone={<IconeCible className="h-7 w-7" />}
        titre="Le détail du score"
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
