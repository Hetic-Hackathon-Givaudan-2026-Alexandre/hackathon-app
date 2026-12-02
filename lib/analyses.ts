import { getDerniereAnalyse, type Trend } from '@/lib/trends';

export type AvisData = { recommandation: string; explication: string };

/** Dernier avis de l'équipe Data pour chaque tendance (quand il existe). Serveur uniquement. */
export async function avisParTendance(
  trends: Trend[],
): Promise<Record<string, AvisData>> {
  const avis: Record<string, AvisData> = {};
  await Promise.all(
    trends.map(async (t) => {
      const a = await getDerniereAnalyse(t.id);
      if (a) avis[t.id] = a;
    }),
  );
  return avis;
}
