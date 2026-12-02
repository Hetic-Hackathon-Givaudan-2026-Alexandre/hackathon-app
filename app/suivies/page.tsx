import Favoris from '@/app/components/Favoris';
import { avisParTendance } from '@/lib/analyses';
import { getTrends } from '@/lib/trends';

export const dynamic = 'force-dynamic';

/** Onglet Mes tendances : les tendances suivies et leur évolution. */
export default async function PageFavoris() {
  const trends = await getTrends();
  const avis = await avisParTendance(trends);
  return (
    <main className="mx-auto max-w-[1680px] px-4 pt-28 pb-10 sm:pt-32 sm:px-6 lg:px-12">
      <Favoris trends={trends} avis={avis} />
    </main>
  );
}
