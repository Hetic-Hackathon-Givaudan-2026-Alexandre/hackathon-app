import Link from 'next/link';
import BarreRecherche from '@/app/components/BarreRecherche';
import { BandeauBrief, ListeBriefs } from '@/app/components/Briefs';
import CarteTendance from '@/app/components/CarteTendance';
import { BoutonProposer } from '@/app/components/Lancer';
import { avisParTendance } from '@/lib/analyses';
import { rechercher } from '@/lib/recherche';
import { getTrends } from '@/lib/trends';

export const dynamic = 'force-dynamic';

/** Demandes qui donnent un résultat, proposées quand rien ne correspond. */
const EXEMPLES = [
  "boisson aux agrumes pour l'Asie",
  'parfum gourmand',
  'soin de la peau',
  'dessert tendance',
];

export default async function Recherche({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const q = (await searchParams).q?.trim() ?? '';
  const { resultats, source } = q
    ? await rechercher(q, await getTrends())
    : { resultats: [], source: 'mots-cles' as const };
  // De la plus solide à la moins solide ; la première porte l'action principale
  const tries = [...resultats].sort((a, b) => b.trend.score - a.trend.score);
  const avis = await avisParTendance(tries.map((r) => r.trend));

  return (
    <main className="ti-briefs mx-auto max-w-7xl px-4 pt-28 pb-16 sm:pt-36 sm:px-6">
      <h1 className="text-center text-[34px] leading-none font-medium tracking-[-0.035em] sm:text-[52px]">
        Que demande votre client ?
      </h1>
      <p className="mt-4 text-center text-[16px] text-brume">
        Un produit, un ingrédient, un marché.
      </p>
      <div className="mx-auto mt-8 max-w-3xl">
        <BarreRecherche valeur={q} grande />
      </div>
      <BandeauBrief q={q} />

      {q && (
        <section aria-live="polite" className="mt-10">
          {resultats.length ? (
            <>
              <p className="mb-5 text-brume">
                {tries.length} tendance{tries.length > 1 ? 's' : ''}, de la plus
                solide à la moins solide
                {source === 'ia' && <span className="text-sm"> · ✦ IA</span>}
              </p>
              <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {tries.map(({ trend, raison }, i) => (
                  <li
                    key={trend.id}
                    className="flex flex-col gap-2 [&>a]:flex-1"
                  >
                    <CarteTendance trend={trend} raison={raison} />
                    <BoutonProposer
                      trend={trend}
                      q={q}
                      principal={i === 0}
                      recommandation={avis[trend.id]?.recommandation}
                    />
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <div className="verre p-6">
              <p className="text-texte">
                Aucune tendance suivie ne correspond à « {q} ».
              </p>
              <p className="mt-2 text-sm text-brume">
                Aucune tendance de la veille ne correspond. Essayez par exemple
                :
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {EXEMPLES.map((e) => (
                  <li key={e}>
                    <Link
                      href={`/recherche?q=${encodeURIComponent(e)}`}
                      className="inline-flex rounded-full border border-bord px-4 py-1.5 text-sm hover:bg-white/10"
                    >
                      {e}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
      <ListeBriefs />
    </main>
  );
}
