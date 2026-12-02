import Link from 'next/link';
import Illustration from '@/app/components/Illustration';
import { photo } from '@/lib/photos';
import { BadgeEtat, Variation } from '@/app/components/ui';
import { etat, METIERS, type Trend, variation } from '@/lib/modele';

/** Carte d'une tendance (fil du jour, recherche, mes tendances). */
export default function CarteTendance({
  trend,
  suivie = false,
  raison,
}: {
  trend: Trend;
  suivie?: boolean;
  /** Pourquoi elle correspond à la recherche du client */
  raison?: string;
}) {
  return (
    <Link
      href={`/tendance/${trend.id}`}
      className="verre group flex flex-col gap-4 overflow-hidden rounded-[1.6rem]! p-5 transition-all duration-300 hover:-translate-y-1 hover:border-white/20"
    >
      {/* Photo de couverture, fondue dans la carte */}
      {photo(trend.id) && (
        <div
          aria-hidden="true"
          className="pointer-events-none relative -mx-5 -mt-5 -mb-12 h-32 overflow-hidden"
        >
          <img
            src={photo(trend.id)!}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
          />
          <span className="absolute inset-0 bg-gradient-to-b from-transparent via-[#141a26]/60 to-[#141a26]" />
        </div>
      )}
      <div className="relative flex items-start gap-4">
        <Illustration id={trend.id} nom={trend.nom} className="h-14 w-14" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-medium">{trend.nom}</h3>
            {suivie && (
              <span className="rounded-full bg-ambre/15 px-2 py-0.5 text-[13px] text-ambre">
                ★ Suivie
              </span>
            )}
          </div>
          <p className="text-sm text-brume">
            {METIERS[trend.metier]}, {trend.categories.slice(0, 2).join(', ')}
          </p>
        </div>
        <Variation valeur={variation(trend)} />
      </div>

      {/* La raison n'apparaît que si elle apporte quelque chose */}
      {raison && !raison.includes(`${trend.score}/100`) && (
        <p className="line-clamp-2 text-sm text-texte/85">{raison}</p>
      )}

      <div className="mt-auto flex items-center justify-between">
        <BadgeEtat etat={etat(trend.score)} />
        <span className="text-sm text-brume">
          Score{' '}
          <strong className="text-base font-semibold text-texte tabular-nums">
            {trend.score}
          </strong>
          /100
        </span>
      </div>
    </Link>
  );
}
