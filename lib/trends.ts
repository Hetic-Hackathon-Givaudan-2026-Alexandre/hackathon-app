import {
  lireTendanceData,
  lireTendancesData,
  type DonneesData,
} from '@/lib/data-api';
import { pool } from '@/lib/db';
import { etat, type Trend } from '@/lib/modele';

export * from '@/lib/modele';

type TrendEnBase = Omit<Trend, 'source'>;

const COLONNES = `id, nom, metier, categories, description, pays, emoji, notes,
  score, score_veille, evolution, recurrence, diffusion, courbe, arome_ref, simule,
  confiance, sources, to_char(maj_data, 'YYYY-MM-DD') AS maj_data,
  croissance_12m`;

/**
 * Données de l'API Data si elle a répondu, sinon celles de la base (cache).
 * Les tendances que Data ne suit pas restent marquées « simulé ».
 */
function fusionner(
  t: TrendEnBase,
  d: DonneesData | undefined,
  courbe: number[] | null = null,
): Trend {
  if (!d) return { ...t, source: t.simule ? 'simule' : 'cache' };
  return {
    ...t,
    score: d.score,
    score_veille: d.score !== t.score ? t.score : t.score_veille,
    evolution: d.evolution,
    recurrence: d.recurrence,
    diffusion: d.diffusion,
    courbe: courbe ?? t.courbe,
    confiance: d.confiance,
    sources: d.sources,
    maj_data: d.maj_data,
    croissance_12m: d.croissance12m ?? t.croissance_12m,
    simule: false,
    source: 'api',
  };
}

/** Met le cache à jour quand l'API Data a renvoyé autre chose. */
async function mettreEnCache(avant: TrendEnBase, apres: Trend) {
  const champs = [
    'score',
    'evolution',
    'recurrence',
    'diffusion',
    'courbe',
    'confiance',
    'sources',
    'maj_data',
    'croissance_12m',
  ] as const;
  const change = champs.some(
    (c) => JSON.stringify(avant[c]) !== JSON.stringify(apres[c]),
  );
  if (!change && avant.simule === apres.simule) return;
  try {
    await pool.query(
      `UPDATE trends SET score = $2, score_veille = $3, evolution = $4,
         recurrence = $5, diffusion = $6, courbe = $7, confiance = $8,
         sources = $9, maj_data = $10, croissance_12m = $11, simule = false
       WHERE id = $1`,
      [
        apres.id,
        apres.score,
        apres.score_veille,
        apres.evolution,
        apres.recurrence,
        apres.diffusion,
        apres.courbe,
        apres.confiance,
        apres.sources,
        apres.maj_data,
        apres.croissance_12m,
      ],
    );
  } catch {
    // Le cache n'est pas à jour, mais la page s'affiche quand même
  }
}

export async function getTrends(): Promise<Trend[]> {
  const [{ rows }, data] = await Promise.all([
    pool.query<TrendEnBase>(`SELECT ${COLONNES} FROM trends`),
    lireTendancesData(),
  ]);
  const trends = rows.map((t) => fusionner(t, data?.get(t.id)));
  await Promise.all(
    trends.map((t, i) => t.source === 'api' && mettreEnCache(rows[i], t)),
  );
  return trends.sort((a, b) => b.score - a.score);
}

export interface Analyse {
  recommandation: string;
  explication: string;
  modele: string;
}

/** Dernière explication enregistrée (celles de l'équipe Data ou de l'IA). */
export async function getDerniereAnalyse(id: string): Promise<Analyse | null> {
  const { rows } = await pool.query<Analyse>(
    `SELECT recommandation, explication, modele FROM analyses
     WHERE trend_id = $1 ORDER BY created_at DESC, id DESC LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

/** Garde l'explication pré-calculée par l'IA de Data si elle est nouvelle. */
async function enregistrerExplicationData(trend: Trend, explication: string) {
  try {
    const derniere = await getDerniereAnalyse(trend.id);
    if (derniere?.explication === explication) return;
    const e = etat(trend.score);
    await pool.query(
      'INSERT INTO analyses (trend_id, recommandation, explication, modele) VALUES ($1, $2, $3, $4)',
      [
        trend.id,
        e === 'durable'
          ? 'suivre'
          : e === 'surveiller'
            ? 'attendre'
            : 'ignorer',
        explication,
        'qwen2.5:7b (équipe Data, via leur API)',
      ],
    );
  } catch {
    // Sans effet sur l'affichage : on garde l'explication précédente
  }
}

export async function getTrend(id: string): Promise<Trend | undefined> {
  const [{ rows }, data] = await Promise.all([
    pool.query<TrendEnBase>(`SELECT ${COLONNES} FROM trends WHERE id = $1`, [
      id,
    ]),
    lireTendanceData(id),
  ]);
  if (!rows[0]) return undefined;
  const trend = fusionner(rows[0], data?.donnees, data?.courbe);
  if (data) {
    await mettreEnCache(rows[0], trend);
    if (data.donnees.explication) {
      await enregistrerExplicationData(trend, data.donnees.explication);
    }
  }
  return trend;
}
