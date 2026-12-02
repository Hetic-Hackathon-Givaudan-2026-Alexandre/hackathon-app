/** Modèle d'une tendance et calculs purs (utilisables côté navigateur). */

export type Metier = 'taste' | 'fragrance' | 'beauty';
export type Etat = 'durable' | 'surveiller' | 'buzz';

export interface Trend {
  id: string;
  nom: string;
  metier: Metier;
  categories: string[];
  description: string;
  /** Pays où la tendance monte ; le premier est le pays d'origine */
  pays: string[];
  emoji: string;
  notes: string[];
  /** Score de durabilité sur 100, calculé par l'équipe Data */
  score: number;
  /** Score de la veille ; null pour une nouvelle tendance */
  score_veille: number | null;
  evolution: number;
  recurrence: number;
  diffusion: number;
  /** Intérêt de recherche mensuel (0-100), 60 mois de déc. 2021 à nov. 2026 */
  courbe: number[];
  arome_ref: string | null;
  simule: boolean;
  /** Fiabilité donnée par l'équipe Data, selon le nombre de sources */
  confiance: 'basse' | 'moyenne' | 'élevée' | null;
  /** Sources réelles utilisées par l'équipe Data */
  sources: string[];
  /** Date de la collecte Data (AAAA-MM-JJ) */
  maj_data: string | null;
  /** Croissance de l'intérêt sur 12 mois en %, toutes sources (équipe Data) */
  croissance_12m: number | null;
  /** D'où vient l'affichage : API Data en direct, base (cache) ou simulé */
  source: 'api' | 'cache' | 'simule';
}

export const METIERS: Record<Metier, string> = {
  // Divisions Givaudan
  taste: 'Taste & Wellbeing',
  fragrance: 'Fragrance & Beauty',
  beauty: 'Active Beauty',
};

export const ETATS: Record<Etat, string> = {
  durable: 'Durable',
  surveiller: 'À surveiller',
  buzz: 'Buzz',
};

/**
 * Seuils de l'équipe Data (validate_score.py, 79 % de bons classements sur
 * 28 cas) : ≥ 35 durable. Zone « à surveiller » 25-34 : choix Tech à confirmer.
 */
export function etat(score: number): Etat {
  return score >= 35 ? 'durable' : score >= 25 ? 'surveiller' : 'buzz';
}

/** Nom sans sous-titre (« Swicy : sucré + piment » → « Swicy »). */
export function nomCourt(trend: Pick<Trend, 'nom'>) {
  return trend.nom.split(' :')[0];
}

/** Variation depuis la veille ; null pour une nouvelle tendance. */
export function variation(trend: Trend): number | null {
  return trend.score_veille === null ? null : trend.score - trend.score_veille;
}

/** Libellé du mois i de la courbe (0 = décembre 2021). */
export function moisCourbe(i: number) {
  const date = new Date(2021, 11 + i, 1);
  return date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
}

/** Variation de l'intérêt sur 12 mois, en %. */
export function variation12Mois(trend: Trend) {
  // Même formule que l'équipe Data (collect_trends.py) : moyenne des 3
  // derniers mois contre les 3 mêmes mois un an plus tôt, plancher à 5
  // pour qu'une courbe partie de 0 ne donne pas +9 900 %
  if (trend.croissance_12m !== null && trend.croissance_12m !== undefined)
    return trend.croissance_12m;
  const c = trend.courbe;
  const moyenne = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
  const recent = moyenne(c.slice(-3));
  const avant = moyenne(c.slice(-15, -12));
  return Math.round(((recent - avant) / Math.max(avant, 5)) * 100);
}

/**
 * Résumé du fil du jour en 3 phrases, calculé à partir des variations
 * (déterministe : pas d'appel à l'IA, donc instantané et toujours juste).
 */
export function resumeDuJour(trends: Trend[]) {
  const avecVariation = trends.filter((t) => t.score_veille !== null);
  const hausse = [...avecVariation].sort(
    (a, b) => (variation(b) ?? 0) - (variation(a) ?? 0),
  )[0];
  const baisse = [...avecVariation].sort(
    (a, b) => (variation(a) ?? 0) - (variation(b) ?? 0),
  )[0];
  const nouvelles = trends.filter((t) => t.score_veille === null);

  const phrases: string[] = [];
  if (hausse && (variation(hausse) ?? 0) > 0) {
    phrases.push(
      `${hausse.nom} gagne ${variation(hausse)} points et passe à ${hausse.score}/100 : ${ETATS[etat(hausse.score)].toLowerCase()}.`,
    );
  }
  if (baisse && (variation(baisse) ?? 0) < 0) {
    phrases.push(
      `${baisse.nom} perd ${-(variation(baisse) ?? 0)} points : la tendance retombe.`,
    );
  }
  if (nouvelles.length) {
    phrases.push(
      `${nouvelles.length === 1 ? 'Nouvelle tendance' : 'Nouvelles tendances'} à regarder : ${nouvelles.map((t) => t.nom).join(', ')}.`,
    );
  }
  return phrases;
}
