import { notFound } from 'next/navigation';
import FicheTendance from '@/app/components/fiche/FicheTendance';
import { proposition } from '@/lib/catalogue';
import { getDerniereAnalyse, getTrend, getTrends } from '@/lib/trends';

export const dynamic = 'force-dynamic';

/** Fiche d'une tendance (maquettes P2 à P5) : données lues dans PostgreSQL. */
export default async function PageTendance({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trend = await getTrend(id);
  if (!trend) notFound();
  const [p, toutes, analyse] = await Promise.all([
    proposition(trend),
    getTrends(),
    getDerniereAnalyse(trend.id),
  ]);

  return (
    <main>
      <FicheTendance
        trend={trend}
        proposition={p}
        toutes={toutes}
        analyse={analyse}
      />
    </main>
  );
}
