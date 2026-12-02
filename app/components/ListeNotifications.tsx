'use client';

import Link from 'next/link';
import Illustration from '@/app/components/Illustration';
import { IconeLoupe } from '@/app/components/icones';
import { BRIEFS, statutBrief } from '@/lib/briefs';
import { useLancements } from '@/lib/lancements';
import { nomCourt, type Trend } from '@/lib/modele';
import { useSuivies } from '@/lib/suivi';

interface Notif {
  trend?: Trend;
  demande?: string;
  ton: string;
  titre: string;
  detail: string;
  quand: string;
  groupe: string;
}

const GROUPES = ['Briefs', 'Vos tendances', 'Nouveautés'];

/** Notifications : briefs à traiter, tendances suivies qui bougent, nouveautés. */
export default function ListeNotifications({ trends }: { trends: Trend[] }) {
  const { ids } = useSuivies();
  const lancements = useLancements();
  const liste: Notif[] = [];
  for (const t of trends) {
    if (
      t.score_veille !== null &&
      ids.includes(t.id) &&
      t.score !== t.score_veille
    ) {
      const d = t.score - t.score_veille;
      liste.push({
        trend: t,
        ton: d > 0 ? 'bg-lueur' : 'bg-alerte',
        titre: `${nomCourt(t)} ${d > 0 ? 'gagne' : 'perd'} ${Math.abs(d)} point${Math.abs(d) > 1 ? 's' : ''}`,
        detail: `Score ${t.score}/100, contre ${t.score_veille} hier.`,
        quand: 'Aujourd’hui',
        groupe: 'Vos tendances',
      });
    }
    if (t.score_veille === null)
      liste.push({
        trend: t,
        ton: 'bg-[#5accff]',
        titre: `Nouvelle tendance : ${nomCourt(t)}`,
        detail: `Entre dans la veille à ${t.score}/100.`,
        quand: 'Aujourd’hui',
        groupe: 'Nouveautés',
      });
  }
  for (const b of BRIEFS)
    if (statutBrief(b, lancements) === 'À traiter')
      liste.push({
        demande: b.demande,
        ton: 'bg-ambre',
        titre: `Nouveau brief : ${b.client}`,
        detail: `${b.demande} (simulé)`,
        quand: b.recu,
        groupe: 'Briefs',
      });

  return (
    <>
      {GROUPES.map((g) => {
        const x = liste.filter((n) => n.groupe === g);
        if (!x.length) return null;
        return (
          <section key={g} className="mt-10">
            <h2 className="text-[14px] text-texte/60">{g}</h2>
            <ul className="mt-3 divide-y divide-white/10 rounded-2xl verre-fonce">
              {x.map((n) => (
                <li key={n.titre}>
                  <Link
                    href={
                      n.demande
                        ? `/recherche?q=${encodeURIComponent(n.demande)}`
                        : `/tendance/${n.trend?.id}`
                    }
                    className="group flex items-center gap-4 px-5 py-4 hover:bg-white/[0.04]"
                  >
                    {n.trend ? (
                      <Illustration
                        id={n.trend.id}
                        nom={n.trend.nom}
                        className="h-11 w-11"
                      />
                    ) : (
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-ambre/15 text-ambre">
                        <IconeLoupe className="h-5 w-5" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[15.5px]">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${n.ton}`}
                        />
                        {n.titre}
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-texte/60">
                        {n.detail}
                      </span>
                    </span>
                    <span className="shrink-0 text-[12.5px] text-texte/50">
                      {n.quand}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
