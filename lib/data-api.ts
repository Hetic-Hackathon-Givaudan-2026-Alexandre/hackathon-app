/**
 * Appels à l'API de l'équipe Data (ADR 0009), uniquement côté serveur :
 * leur API n'autorise pas les appels depuis le navigateur (pas de CORS).
 * Adresse dans DATA_API_URL ; sans elle, ou si l'API ne répond pas en 3 s,
 * on renvoie null et le site lit la base (le cache).
 */

const DELAI_MS = 3_000;

/** Nos identifiants → ceux de l'API Data (validé avec l'équipe Data). */
export const CORRESPONDANCE: Record<string, string> = {
  yuzu: 'yuzu',
  'serum-peptides': 'peptide_serum',
  matcha: 'matcha',
  'pistache-gourmande': 'pistache',
  kombucha: 'kombucha',
  'dubai-chocolate': 'chocolat_de_dubai',
  ube: 'ube',
};

export interface DonneesData {
  score: number;
  evolution: number;
  recurrence: number;
  diffusion: number;
  confiance: 'basse' | 'moyenne' | 'élevée';
  sources: string[];
  maj_data: string;
  explication: string | null;
}

async function appeler(chemin: string): Promise<unknown> {
  const base = process.env.DATA_API_URL;
  if (!base) return null;
  try {
    const reponse = await fetch(`${base.replace(/\/$/, '')}${chemin}`, {
      // Évite la page d'avertissement de ngrok ; sans effet ailleurs
      headers: { 'ngrok-skip-browser-warning': 'true' },
      cache: 'no-store',
      signal: AbortSignal.timeout(DELAI_MS),
    });
    return reponse.ok ? await reponse.json() : null;
  } catch {
    return null;
  }
}

const entier = (v: unknown): v is number =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100;

/** Vérifie une tendance renvoyée par l'API (on n'affiche rien d'invalide). */
function valider(t: unknown): DonneesData | null {
  const d = t as Record<string, unknown> | null;
  if (
    !d ||
    !entier(d.score) ||
    !entier(d.evolution_score) ||
    !entier(d.recurrence_score) ||
    !entier(d.diffusion_score) ||
    !['basse', 'moyenne', 'élevée'].includes(d.confidence as string) ||
    !Array.isArray(d.sources) ||
    typeof d.collected_at !== 'string'
  ) {
    return null;
  }
  return {
    score: d.score,
    evolution: d.evolution_score,
    recurrence: d.recurrence_score,
    diffusion: d.diffusion_score,
    confiance: d.confidence as DonneesData['confiance'],
    sources: d.sources.filter((s): s is string => typeof s === 'string'),
    maj_data: d.collected_at.slice(0, 10),
    explication: typeof d.ia_explication === 'string' ? d.ia_explication : null,
  };
}

/** Toutes les tendances connues de Data, rangées par NOS identifiants. */
export async function lireTendancesData(): Promise<Map<
  string,
  DonneesData
> | null> {
  const liste = await appeler('/trends?limit=200');
  if (!Array.isArray(liste)) return null;
  const parIdData = new Map(
    liste.map((t) => [(t as { trend_id?: unknown }).trend_id, t]),
  );
  const resultat = new Map<string, DonneesData>();
  for (const [id, idData] of Object.entries(CORRESPONDANCE)) {
    const donnees = valider(parIdData.get(idData));
    if (donnees) resultat.set(id, donnees);
  }
  return resultat;
}

/** Une tendance et sa courbe Google Trends (60 derniers mois). */
export async function lireTendanceData(
  id: string,
): Promise<{ donnees: DonneesData; courbe: number[] | null } | null> {
  const idData = CORRESPONDANCE[id];
  if (!idData) return null;
  const [fiche, serie] = await Promise.all([
    appeler(`/trends/${idData}`),
    appeler(`/trends/${idData}/timeseries?source=google_trends`),
  ]);
  const donnees = valider(fiche);
  if (!donnees) return null;
  const valeurs = Array.isArray(serie)
    ? serie.map((p) =>
        Math.round((p as { value_norm?: number }).value_norm ?? NaN),
      )
    : [];
  const courbe =
    valeurs.length >= 60 && valeurs.every((v) => v >= 0 && v <= 100)
      ? valeurs.slice(-60)
      : null;
  return { donnees, courbe };
}
