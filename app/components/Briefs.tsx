'use client';

import Link from 'next/link';
import { Fleche } from '@/app/components/Decision';
import {
  BRIEFS,
  briefDeLaDemande,
  COULEUR_STATUT,
  initialesClient,
  statutBrief,
} from '@/lib/briefs';
import { useLancements } from '@/lib/lancements';

/** Mes briefs : la liste des demandes reçues (simulées, Salesforce). */
export function ListeBriefs() {
  const lancements = useLancements();
  return (
    <section className="mx-auto mt-16 max-w-3xl">
      <h2 className="text-[22px]">Briefs reçus</h2>
      <ul className="mt-4 divide-y divide-white/10 rounded-2xl verre-fonce">
        {BRIEFS.map((b) => {
          const statut = statutBrief(b, lancements);
          return (
            <li key={b.id}>
              <Link
                href={`/recherche?q=${encodeURIComponent(b.demande)}`}
                className="group flex items-center gap-4 px-5 py-4 hover:bg-white/[0.04]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px]">
                    {b.demande}
                  </span>
                  <span className="mt-0.5 block truncate text-[13px] text-texte/60">
                    {b.client} · {b.de} · {b.recu}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[12.5px] ${COULEUR_STATUT[statut]}`}
                >
                  {statut}
                </span>
                <Fleche className="h-4 w-4 text-texte/40" />
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[12.5px] text-texte/45">
        Briefs transmis par Salesforce · données simulées
      </p>
    </section>
  );
}

/** Le brief ouvert : qui le demande, quoi, et les trois étapes. */
export function BandeauBrief({ q }: { q: string }) {
  const lancements = useLancements();
  const b = briefDeLaDemande(q);
  if (!b) return null;
  const statut = statutBrief(b, lancements);
  return (
    <section className="mx-auto mt-8 max-w-3xl ds-carte p-5">
      <div className="flex items-start gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-[14px] font-medium">
          {initialesClient(b.client)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="ds-micro">
            Brief de {b.de} · {b.recu}
          </p>
          <p className="mt-0.5 text-[18px]">{b.client}</p>
          <p className="mt-1 text-[15px] text-texte/80">« {b.demande} »</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[12.5px] ${COULEUR_STATUT[statut]}`}
        >
          {statut}
        </span>
      </div>
      <ol className="ds-etapes mt-5">
        {[
          ['1', 'Choisissez une tendance ci-dessous'],
          ['2', 'Cliquez sur « Proposer »'],
          ['3', 'Les équipes reçoivent la fiche'],
        ].map(([n, t]) => (
          <li key={n}>
            <span>{n}</span>
            {t}
          </li>
        ))}
      </ol>
    </section>
  );
}
