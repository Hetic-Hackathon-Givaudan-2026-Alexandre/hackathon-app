/**
 * Indicateurs affichés sur les maquettes (audience, prix, cycle de vie,
 * intensité par région), calculés à partir des colonnes existantes
 * (`courbe`, `diffusion`, `pays`, arôme du catalogue).
 *
 * SIMULÉS : la base ne contient pas encore ces mesures. Les calculs sont
 * déterministes (même tendance = mêmes chiffres) et utilisables dans le
 * navigateur (aucun accès à PostgreSQL ici). À remplacer par les vraies
 * données de l'équipe Data.
 */
import { etat, type Trend, variation } from '@/lib/modele';
import { PAYS } from '@/lib/pays';

export const CYCLE = ['Émergence', 'Croissance', 'Maturité', 'Déclin'] as const;

/** Nombre pseudo-aléatoire stable entre 0 et 1, tiré de l'identifiant. */
function graine(texte: string, sel = 0) {
  let h = 2166136261 ^ sel;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

const dernier = (t: Trend) => t.courbe.length - 1;

/** Variation en % entre deux valeurs. */
function pourcent(avant: number, apres: number) {
  return Math.round(((apres - avant) / Math.max(avant, 1)) * 100);
}

/** Étape du cycle de vie aujourd'hui (règle du document Product). */
export function etapeCycle(trend: Trend) {
  if (trend.score_veille === null) return 0;
  if (etat(trend.score) === 'buzz' || (variation(trend) ?? 0) <= -5) return 3;
  if (trend.evolution >= 70) return 1;
  return 2;
}

/** Étape du cycle de vie un mois donné, lue sur la courbe d'intérêt. */
export function etapeAuMois(trend: Trend, mois: number) {
  const c = trend.courbe;
  const niveau = c[mois];
  const pente = niveau - c[Math.max(0, mois - 6)];
  if (niveau < 30) return 0;
  if (pente >= 8) return 1;
  if (pente <= -8) return 3;
  return 2;
}

export interface Audience {
  mentions: number;
  vues: number;
  interactions: number;
  pays: number;
  /** Variations sur 12 mois (en %, sauf pays : en nombre) */
  varMentions: number | null;
  varVues: number | null;
  varInteractions: number | null;
  varPays: number | null;
}

/** Mentions, vues, interactions et pays actifs pour un mois (par défaut : le dernier). */
export function audience(trend: Trend, mois = dernier(trend)): Audience {
  const g = graine(trend.id);
  const echelle =
    (0.9 + 0.8 * g) * 1e6 * (0.55 + (0.45 * trend.diffusion) / 100);
  const calcul = (m: number) => {
    const niveau = trend.courbe[Math.max(0, m)] / 100;
    const mentions = echelle * niveau;
    const vues = mentions * (48 + 20 * graine(trend.id, 1));
    const interactions = vues * (0.058 + 0.02 * graine(trend.id, 2));
    const paysMax = trend.pays.length * 3 + Math.round(trend.diffusion / 6);
    const pays = Math.max(1, Math.round(paysMax * (0.25 + 0.75 * niveau)));
    return { mentions, vues, interactions, pays };
  };
  const a = calcul(mois);
  const avant = mois >= 12 ? calcul(mois - 12) : null;
  return {
    ...a,
    varMentions: avant ? pourcent(avant.mentions, a.mentions) : null,
    varVues: avant
      ? Math.round(
          pourcent(avant.vues, a.vues) * (0.78 + 0.1 * graine(trend.id, 3)),
        )
      : null,
    varInteractions: avant
      ? Math.round(
          pourcent(avant.interactions, a.interactions) *
            (0.86 + 0.1 * graine(trend.id, 4)),
        )
      : null,
    varPays: avant ? a.pays - avant.pays : null,
  };
}

/** 1 240 000 → « 1,24 M » ; 312 000 → « 312 K ». */
export function compact(n: number) {
  if (n >= 1e9) {
    return `${(n / 1e9).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Md`;
  }
  if (n >= 1e6) {
    const v = n / 1e6;
    return `${v.toLocaleString('fr-FR', { maximumFractionDigits: v >= 10 ? 1 : 2 })} M`;
  }
  if (n >= 1e3) return `${Math.round(n / 1e3).toLocaleString('fr-FR')} K`;
  return Math.round(n).toLocaleString('fr-FR');
}

/** Intensité (0-100) de la tendance dans une région, un mois donné. */
export function intensiteRegion(trend: Trend, region: string, mois: number) {
  const niveau = trend.courbe[mois];
  if (region === 'monde') return niveau;
  const regions = trend.pays.map((p) => PAYS[p]?.region);
  const poids =
    regions[0] === region ? 1 : regions.includes(region) ? 0.78 : 0.3;
  return Math.round(niveau * poids);
}

/**
 * Mois où la tendance apparaît dans chaque pays : le pays d'origine d'abord,
 * puis les autres à mesure que l'intérêt monte (simulé à partir de la courbe).
 */
export function emergences(trend: Trend) {
  const c = trend.courbe;
  const max = Math.max(...c, 1);
  const pays = trend.pays.filter((p) => PAYS[p]);
  // Courbe déjà haute au départ : la tendance était installée avant 2022
  if (c[0] >= max * 0.5) {
    return pays.map((p, k) => ({ pays: p, mois: Math.min(k * 2, 10) }));
  }
  const debut = Math.max(
    0,
    c.findIndex((v) => v >= max * 0.15),
  );
  let precedent = debut;
  return pays.map((p, k) => {
    if (k === 0) return { pays: p, mois: debut };
    const seuil = max * (0.15 + (k / pays.length) * 0.6);
    const i = c.findIndex((v, m) => m > precedent && v >= seuil);
    precedent = i === -1 ? Math.min(c.length - 1, precedent + 2) : i;
    return { pays: p, mois: precedent };
  });
}

/** Pays où la tendance est déjà présente un mois donné. */
export function paysActifs(trend: Trend, mois: number) {
  return emergences(trend)
    .filter((e) => e.mois <= mois)
    .map((e) => e.pays);
}

/**
 * Zones à allumer en vert sur le globe. Sans mois : tous les pays.
 * Avec un mois : seulement les pays déjà atteints, plus ou moins lumineux
 * selon l'intérêt ce mois-là.
 */
export function zonesGlobe(trend: Trend, mois?: number) {
  const max = Math.max(...trend.courbe, 1);
  const actifs = mois === undefined ? trend.pays : paysActifs(trend, mois);
  const niveau =
    mois === undefined ? 1 : Math.max(0.2, trend.courbe[mois] / max);
  return actifs
    .filter((p) => PAYS[p])
    .map((p) => ({
      lat: PAYS[p].lat,
      lng: PAYS[p].lng,
      rayon: PAYS[p].rayon * (p === trend.pays[0] ? 1.35 : 1.15),
      intensite: (p === trend.pays[0] ? 1 : 0.72) * niveau,
    }));
}

/** Sens de la tendance : en hausse, en baisse ou stable. */
export function direction(trend: Trend): 'hausse' | 'baisse' | 'stable' {
  const c = trend.courbe;
  const n = c.length;
  const var12 = ((c[n - 1] - c[n - 13]) / Math.max(c[n - 13], 1)) * 100;
  const v = variation(trend) ?? 0;
  if (var12 <= -8 || v <= -3) return 'baisse';
  if (var12 >= 8 && v >= 0) return 'hausse';
  return 'stable';
}

/**
 * Depuis combien de mois la tendance monte (depuis son creux des 3 dernières
 * années) ou baisse (depuis son pic).
 */
export function dureeSens(trend: Trend) {
  const c = trend.courbe;
  const n = c.length;
  const fenetre = c.slice(n - 36);
  if (direction(trend) === 'baisse') {
    const pic = fenetre.indexOf(Math.max(...fenetre));
    return { monte: false, mois: Math.max(1, fenetre.length - 1 - pic) };
  }
  const creux = fenetre.indexOf(Math.min(...fenetre));
  return { monte: true, mois: Math.max(1, fenetre.length - 1 - creux) };
}

/** Points du graphique d'intérêt pour une période (3M, 6M, 12M, 5A). */
export function serieInteret(
  trend: Trend,
  periode: '3M' | '6M' | '12M' | '5A',
) {
  const n = { '3M': 3, '6M': 6, '12M': 12, '5A': trend.courbe.length }[periode];
  const debut = trend.courbe.length - n;
  return trend.courbe.slice(debut).map((valeur, i) => ({
    mois: debut + i,
    libelle: libelleMois(debut + i, periode === '5A'),
    valeur,
  }));
}

/** « Nov », « Janv. 2022 »… pour le mois i de la courbe (0 = déc. 2021). */
export function libelleMois(i: number, avecAnnee = false) {
  const date = new Date(2021, 11 + i, 1);
  if (avecAnnee) return String(date.getFullYear());
  const m = date
    .toLocaleDateString('fr-FR', { month: 'short' })
    .replace('.', '');
  return m.charAt(0).toUpperCase() + m.slice(1);
}

/** « Janvier 2022 » pour le mois i de la courbe. */
export function moisLong(i: number) {
  const m = new Date(2021, 11 + i, 1).toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });
  return m.charAt(0).toUpperCase() + m.slice(1);
}

/* ------------------------------------------------------------------ */
/* Ressources : matière première (catalogue) et prix                    */
/* ------------------------------------------------------------------ */

export interface MatierePremiere {
  disponibilite: 'disponible' | 'tendue' | 'rare';
  /** null : catalogue de l'équipe Data (prix au kilo à la place) */
  cout: 'stable' | 'hausse' | 'baisse' | null;
  recolte: string;
}

export type Ton = 'bon' | 'moyen' | 'mauvais';

/** Les 4 « ressources clés » des maquettes, avec leur couleur. */
export function ressourcesCles(m: MatierePremiere | null) {
  if (!m) {
    return [
      {
        cle: 'disponibilite',
        libelle: 'Disponibilité',
        valeur: 'À créer',
        ton: 'moyen' as Ton,
      },
      {
        cle: 'cout',
        libelle: 'Coût',
        valeur: 'À chiffrer',
        ton: 'moyen' as Ton,
      },
      {
        cle: 'saison',
        libelle: 'Saisonnalité',
        valeur: '—',
        ton: 'moyen' as Ton,
      },
      {
        cle: 'risque',
        libelle: 'Risque appro.',
        valeur: '—',
        ton: 'moyen' as Ton,
      },
    ];
  }
  const dispo = {
    disponible: ['Élevée', 'bon'],
    tendue: ['Modérée', 'moyen'],
    rare: ['Faible', 'mauvais'],
  }[m.disponibilite];
  const cout = {
    stable: ['Stable', 'bon'],
    hausse: ['En hausse', 'moyen'],
    baisse: ['En baisse', 'bon'],
  }[m.cout ?? 'stable'];
  const continue_ = /toute|synthèse/i.test(m.recolte);
  const risque = {
    disponible: ['Faible', 'bon'],
    tendue: ['Modéré', 'moyen'],
    rare: ['Élevé', 'mauvais'],
  }[m.disponibilite];
  return [
    {
      cle: 'disponibilite',
      libelle: 'Disponibilité',
      valeur: dispo[0],
      ton: dispo[1] as Ton,
    },
    { cle: 'cout', libelle: 'Coût', valeur: cout[0], ton: cout[1] as Ton },
    {
      cle: 'saison',
      libelle: 'Saisonnalité',
      valeur: continue_ ? 'Faible' : 'Modérée',
      ton: (continue_ ? 'bon' : 'moyen') as Ton,
    },
    {
      cle: 'risque',
      libelle: 'Risque appro.',
      valeur: risque[0],
      ton: risque[1] as Ton,
    },
  ];
}

export const MARCHES = {
  global: { nom: 'Marché global', facteur: 1.04 },
  asie: { nom: 'Asie', facteur: 1.09 },
  europe: { nom: 'Europe', facteur: 1 },
  amerique: { nom: 'Amériques', facteur: 1.13 },
} as const;
export type Marche = keyof typeof MARCHES;

/** Prix moyen à la tonne (USD) sur 12 mois, suit l'intérêt et le coût de la matière. */
export function seriePrix(
  trend: Trend,
  matiere: MatierePremiere | null,
  marche: Marche = 'global',
) {
  const g = graine(trend.id, 7);
  const base = (3200 + 8200 * g) * MARCHES[marche].facteur;
  const tendance =
    matiere?.cout === 'hausse'
      ? 0.016
      : matiere?.cout === 'baisse'
        ? -0.008
        : 0.004;
  const n = trend.courbe.length;
  return trend.courbe.slice(n - 12).map((niveau, i) => ({
    mois: n - 12 + i,
    libelle: libelleMois(n - 12 + i),
    valeur: Math.round(
      base *
        (0.7 + (0.42 * niveau) / 100) *
        (1 + tendance * i) *
        (1 + 0.028 * Math.sin(i * 1.7 + g * 9)),
    ),
  }));
}

export function statsPrix(serie: { valeur: number }[]) {
  const v = serie.map((p) => p.valeur);
  const variations = v.slice(1).map((x, i) => (x - v[i]) / v[i]);
  const moyenne = variations.reduce((a, b) => a + b, 0) / variations.length;
  const ecart = Math.sqrt(
    variations.reduce((a, b) => a + (b - moyenne) ** 2, 0) / variations.length,
  );
  const volatilite: [string, Ton] =
    ecart < 0.025
      ? ['Faible', 'bon']
      : ecart < 0.05
        ? ['Modérée', 'moyen']
        : ['Élevée', 'mauvais'];
  return {
    actuel: v[v.length - 1],
    evol12: pourcent(v[0], v[v.length - 1]),
    evol3: pourcent(v[v.length - 4], v[v.length - 1]),
    volatilite,
  };
}
