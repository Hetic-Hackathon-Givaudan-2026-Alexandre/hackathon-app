import FeedPins from '@/app/components/FeedPins';
import HeroGlobe from '@/app/components/HeroGlobe';
import { avisParTendance } from '@/lib/analyses';
import { getTrends } from '@/lib/trends';

// Lu à chaque requête depuis PostgreSQL (pas au moment du build)
export const dynamic = 'force-dynamic';

/** Accueil : le globe, puis le feed (depuis hier, ce qui monte, associations). */
export default async function Accueil() {
  const trends = await getTrends();
  const analyses = await avisParTendance(trends);
  return (
    <main>
      <HeroGlobe trends={trends} avis={analyses} />
      <FeedPins trends={trends} analyses={analyses} />
    </main>
  );
}
