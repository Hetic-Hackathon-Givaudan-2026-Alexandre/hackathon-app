import ListeNotifications from '@/app/components/ListeNotifications';
import { getTrends } from '@/lib/trends';

export const dynamic = 'force-dynamic';

/** Notifications : ce qui a bougé depuis hier pour Camille. */
export default async function PageNotifications() {
  const trends = await getTrends();
  return (
    <main className="mx-auto max-w-3xl px-4 pt-28 pb-16 sm:px-6 sm:pt-32">
      <h1 className="text-[34px] leading-none font-medium tracking-[-0.035em] sm:text-[44px]">
        Notifications
      </h1>
      <ListeNotifications trends={trends} />
    </main>
  );
}
