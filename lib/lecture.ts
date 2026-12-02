import { direction, etapeCycle } from '@/lib/indicateurs';
import { ETATS, etat, type Trend, variation12Mois } from '@/lib/modele';

/**
 * Notre lecture d'une tendance : l'opportunité vue par Trend Intelligence,
 * formulée comme un avis (jamais un ordre). L'avis de l'équipe Data prime
 * quand il existe ; sinon on lit le score de durabilité et la courbe.
 */
export type Opportunite = 'favorable' | 'a-confirmer' | 'passee';

export const OPPORTUNITES: Record<
  Opportunite,
  { titre: string; court: string }
> = {
  favorable: { titre: 'Opportunité à saisir', court: 'Favorable' },
  'a-confirmer': { titre: 'Opportunité à confirmer', court: 'À confirmer' },
  passee: { titre: 'Fenêtre refermée', court: 'Passée' },
};

const DEPUIS_DATA: Record<string, Opportunite> = {
  suivre: 'favorable',
  attendre: 'a-confirmer',
  ignorer: 'passee',
};

export interface Lecture {
  opportunite: Opportunite;
  /** Pourquoi, en une phrase */
  raison: string;
  /** Position sur le cycle de vie, de 0 (émergence) à 1 (déclin) */
  position: number;
  /** Où commence et finit la fenêtre d'opportunité (0 à 1) */
  fenetre: [number, number];
  /** Avis de l'équipe Data pris en compte */
  parData: boolean;
}

export function lire(trend: Trend, recommandation?: string | null): Lecture {
  const e = etat(trend.score);
  const sens = direction(trend);
  const v12 = variation12Mois(trend);
  let opportunite: Opportunite =
    trend.score >= 45 && sens !== 'baisse'
      ? 'favorable'
      : e === 'buzz' || (sens === 'baisse' && trend.score < 40)
        ? 'passee'
        : 'a-confirmer';
  const parData = !!recommandation && recommandation in DEPUIS_DATA;
  if (parData) opportunite = DEPUIS_DATA[recommandation!];

  // Position : l'étape du cycle, affinée par le niveau actuel vs le pic
  const etape = etapeCycle(trend);
  const c = trend.courbe;
  const ratio = c[c.length - 1] / Math.max(1, Math.max(...c));
  const dansEtape =
    etape === 3 ? 1 - ratio : etape === 2 ? 0.3 + 0.5 * ratio : ratio;
  const position = Math.min(0.97, (etape + 0.15 + 0.7 * dansEtape) / 4);

  const signe = `${v12 >= 0 ? '+' : '−'}${Math.abs(v12)} % sur un an`;
  const raison =
    opportunite === 'favorable'
      ? `Tendance installée (score ${trend.score}/100), intérêt ${signe}.`
      : opportunite === 'passee'
        ? sens === 'baisse'
          ? `Le pic est passé : ${signe}.`
          : `Effet de mode (score ${trend.score}/100), trop court pour une création.`
        : `Signal encore fragile (score ${trend.score}/100, ${signe}).`;
  return {
    opportunite,
    raison,
    position,
    fenetre: [0.22, 0.62],
    parData,
  };
}

/** La même pastille partout : verdict du score et décision courte. */
export const TONS: Record<Opportunite, { cls: string; court: string }> = {
  favorable: { cls: 'ti-ton-ok', court: 'À lancer' },
  'a-confirmer': { cls: 'ti-ton-att', court: 'À confirmer' },
  passee: { cls: 'ti-ton-non', court: 'Ne pas lancer' },
};

export const ORDRE_OPPORTUNITE: Record<Opportunite, number> = {
  favorable: 0,
  'a-confirmer': 1,
  passee: 2,
};

export function decision(trend: Trend, recommandation?: string | null) {
  const l = lire(trend, recommandation);
  return {
    ...l,
    verdict: ETATS[etat(trend.score)],
    titre: OPPORTUNITES[l.opportunite].titre,
    ton: TONS[l.opportunite],
  };
}
