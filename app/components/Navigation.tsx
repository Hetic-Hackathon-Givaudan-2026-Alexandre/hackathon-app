'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BRIEFS, statutBrief } from '@/lib/briefs';
import { useLancements } from '@/lib/lancements';
import { useSuivies } from '@/lib/suivi';

/** Menu en pilule : Explorer, Mes tendances, Mes briefs (à traiter). */
export default function Navigation() {
  const chemin = usePathname();
  const { ids } = useSuivies();
  const lancements = useLancements();
  const aTraiter = BRIEFS.filter(
    (b) => statutBrief(b, lancements) === 'À traiter',
  ).length;
  const liens = [
    {
      href: '/',
      libelle: 'Explorer',
      actif: chemin === '/' || chemin.startsWith('/tendance'),
    },
    {
      href: '/suivies',
      libelle: 'Mes tendances',
      compte: ids.length,
      actif: chemin === '/suivies',
    },
    {
      href: '/recherche',
      libelle: 'Mes briefs',
      compte: aTraiter,
      actif: chemin === '/recherche',
    },
  ];
  return (
    <nav
      aria-label="Navigation principale"
      className="flex rounded-full p-1 shadow-[0_20px_50px_-12px_rgb(0_0_0/0.9)] verre-fonce"
    >
      {liens.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={l.actif ? 'page' : undefined}
          className={`flex items-center gap-2 rounded-full px-3 py-2 text-[14px] transition-colors sm:px-5 sm:text-[15px] ${
            l.actif
              ? 'bg-white text-espace shadow-[0_6px_24px_-8px_rgb(255_255_255/0.5)]'
              : 'text-texte/90 hover:text-texte'
          }`}
        >
          {l.libelle}
          {!!l.compte && (
            <span
              className={`rounded-full px-1.5 text-[13px] tabular-nums ${l.actif ? 'bg-espace/10 text-espace' : 'bg-lueur/20 text-lueur'}`}
            >
              {l.compte}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
