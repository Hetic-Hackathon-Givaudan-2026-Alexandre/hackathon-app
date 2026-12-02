/** Petits éléments d'interface partagés (sans état). */
import {
  ETATS,
  type Etat,
  METIERS,
  type Metier,
  type Trend,
} from '@/lib/modele';

const STYLE_ETAT: Record<Etat, string> = {
  durable: 'bg-lueur/15 text-lueur ring-lueur/30',
  surveiller: 'bg-ambre/15 text-ambre ring-ambre/30',
  buzz: 'bg-alerte/15 text-alerte ring-alerte/30',
};

export function BadgeEtat({ etat }: { etat: Etat }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-medium ring-1 ${STYLE_ETAT[etat]}`}
    >
      {ETATS[etat]}
    </span>
  );
}

/** Variation depuis la veille : « +6 », « −10 » ou « Nouvelle ». */
export function Variation({ valeur }: { valeur: number | null }) {
  if (valeur === null) {
    return (
      <span className="rounded-full bg-lueur/15 px-2.5 py-0.5 text-[13px] font-semibold text-lueur">
        Nouvelle
      </span>
    );
  }
  const couleur =
    valeur > 0 ? 'text-lueur' : valeur < 0 ? 'text-alerte' : 'text-brume';
  const signe = valeur > 0 ? '↑ +' : valeur < 0 ? '↓ −' : '';
  return (
    <span className={`text-sm font-semibold tabular-nums ${couleur}`}>
      {valeur === 0 ? 'stable' : `${signe}${Math.abs(valeur)}`}
    </span>
  );
}

export function Pastille({
  emoji,
  taille = 'md',
}: {
  emoji: string;
  taille?: 'md' | 'lg';
}) {
  const t = taille === 'lg' ? 'h-20 w-20 text-5xl' : 'h-12 w-12 text-2xl';
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-white/15 to-white/[0.03] ring-1 ring-bord ${t}`}
    >
      {emoji}
    </span>
  );
}

export function NomMetier({ metier }: { metier: Metier }) {
  return <>{METIERS[metier]}</>;
}

/** Anneau du score de durabilité (comme sur les maquettes). */
export function AnneauScore({ score, etat }: { score: number; etat: Etat }) {
  const rayon = 52;
  const tour = 2 * Math.PI * rayon;
  const couleur =
    etat === 'durable'
      ? 'var(--color-lueur)'
      : etat === 'surveiller'
        ? 'var(--color-ambre)'
        : 'var(--color-alerte)';
  return (
    <div className="relative h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={rayon}
          fill="none"
          stroke="rgb(255 255 255 / 0.08)"
          strokeWidth="6"
        />
        <circle
          cx="60"
          cy="60"
          r={rayon}
          fill="none"
          stroke={couleur}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${(score / 100) * tour} ${tour}`}
          style={{ filter: `drop-shadow(0 0 6px ${couleur})` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold tabular-nums">{score}</span>
        <span className="text-[13px] text-brume">/100</span>
      </div>
    </div>
  );
}

const SOURCE: Record<Trend['source'], string> = {
  api: "En direct : API de l'équipe Data",
  cache: "Cache : l'API Data n'a pas répondu, dernières données connues",
  simule: 'Données simulées pour le prototype',
};

/** D'où viennent les chiffres affichés, avec la confiance et les sources. */
export function SourceDonnees({ trend }: { trend: Trend }) {
  const date = trend.maj_data
    ? new Date(trend.maj_data).toLocaleDateString('fr-FR')
    : null;
  return (
    <div className="rounded-xl bg-white/[0.04] px-4 py-3 text-sm ring-1 ring-bord">
      <p className="flex items-center gap-2 font-medium">
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${
            trend.source === 'api'
              ? 'bg-lueur shadow-[0_0_8px_var(--color-lueur)]'
              : 'bg-brume'
          }`}
        />
        {SOURCE[trend.source]}
      </p>
      {trend.source !== 'simule' && (
        <p className="mt-1 text-brume">
          {trend.confiance && <>Confiance {trend.confiance}. </>}
          {trend.sources.length > 0 && (
            <>Sources : {trend.sources.join(', ')}. </>
          )}
          {date && <>Collecte du {date}.</>}
        </p>
      )}
    </div>
  );
}
