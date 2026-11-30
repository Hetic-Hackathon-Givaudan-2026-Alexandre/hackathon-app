import { type AromeData, lireAromesData } from '@/lib/data-api';
import { pool } from '@/lib/db';
import type { Metier, Trend } from '@/lib/modele';

export interface Arome {
  ref: string;
  nom: string;
  metier: Metier;
  notes: string[];
  description: string;
  disponibilite: 'disponible' | 'tendue' | 'rare';
  /** null pour le catalogue de l'équipe Data, qui donne un prix à la place */
  cout: 'stable' | 'hausse' | 'baisse' | null;
  prixKg: number | null;
  recolte: string;
  risque: string;
}

export interface Alternative {
  arome: Arome;
  /** Proximité avec la tendance (site) ou faisabilité (équipe Data), en % */
  proximite: number;
  notesCommunes: string[];
}

export interface Proposition {
  /** data : calculé par l'API de l'équipe Data ; site : calcul du site (repli) */
  source: 'data' | 'site';
  /** Arôme qui existe déjà au catalogue, ou null s'il est à créer */
  auCatalogue: Arome | null;
  /** Arôme à développer quand rien n'existe au catalogue (équipe Data) */
  aDevelopper: Arome | null;
  /** La matière principale est rare ou à risque de récolte */
  sousTension: boolean;
  /** Recommandation pré-calculée par l'IA de l'équipe Data */
  recommandationIa: string | null;
  /** Délai de mise sur le marché (expert Givaudan : 1 mois si au catalogue, 6 sinon) */
  delaiMois: number;
  alternatives: Alternative[];
  pistes: { metier: Metier; idee: string }[];
}

export async function getAromes(): Promise<Arome[]> {
  const { rows } = await pool.query<Arome>(
    `SELECT ref, nom, metier, notes, description, disponibilite, cout,
       NULL::float AS "prixKg", recolte, risque
     FROM aromes ORDER BY ref`,
  );
  return rows;
}

/**
 * Proximité entre deux listes de notes (indice de Jaccard), avec un bonus
 * si l'arôme est du même métier. Déterministe : seuls des arômes du
 * catalogue peuvent sortir, jamais un arôme inventé.
 */
function proximite(trend: Trend, arome: Arome) {
  const a = new Set(trend.notes);
  const communes = arome.notes.filter((n) => a.has(n));
  const union = new Set([...trend.notes, ...arome.notes]).size;
  const bonus = arome.metier === trend.metier ? 0.1 : 0;
  const valeur = Math.min(0.99, communes.length / union + bonus);
  return { valeur, communes };
}

/** Pistes produits, une par métier (exemples du document Product). */
function pistes(trend: Trend): Proposition['pistes'] {
  const nom = trend.nom.split(' :')[0].toLowerCase();
  return [
    { metier: 'taste', idee: `Boisson pétillante au ${nom}` },
    { metier: 'fragrance', idee: `Eau de Cologne aux notes de ${nom}` },
    { metier: 'beauty', idee: `Crème mains parfumée au ${nom}` },
  ];
}

const DISPONIBILITE: Record<
  AromeData['disponibilite'],
  Arome['disponibilite']
> = { élevée: 'disponible', moyenne: 'tendue', faible: 'rare' };

/** Arôme de l'API Data, traduit dans le vocabulaire du site. */
function depuisData(a: AromeData, metier: Metier): Arome {
  return {
    ref: a.arome_id,
    nom: a.nom,
    metier,
    notes: [a.famille],
    description: a.note ?? '',
    disponibilite: DISPONIBILITE[a.disponibilite],
    cout: null,
    prixKg: a.prix_kg_eur,
    recolte: a.saisonnalite,
    risque: `Risque de récolte ${a.risque_recolte}, origine : ${a.origine_matiere}.`,
  };
}

/**
 * Ce que Givaudan peut proposer. Pour une tendance lue en direct sur l'API
 * Data, on reprend leur recommandation (ADR 0009) ; sinon, calcul du site.
 */
export async function proposition(trend: Trend): Promise<Proposition> {
  const data = trend.source === 'api' ? await lireAromesData(trend.id) : null;
  if (data) {
    const principal = data.principal
      ? depuisData(data.principal, trend.metier)
      : null;
    return {
      source: 'data',
      auCatalogue: data.principal?.au_catalogue ? principal : null,
      aDevelopper: data.principal?.au_catalogue ? null : principal,
      delaiMois: data.principal?.delai_mois ?? 6,
      sousTension: data.sousTension,
      recommandationIa: data.recommandation,
      alternatives: data.alternatives.slice(0, 3).map((a) => ({
        arome: depuisData(a, trend.metier),
        proximite: a.score_faisabilite ?? 0,
        notesCommunes: [a.famille],
      })),
      pistes: pistes(trend),
    };
  }

  const aromes = await getAromes();
  const auCatalogue = aromes.find((a) => a.ref === trend.arome_ref) ?? null;

  const alternatives = aromes
    .filter((a) => a.ref !== trend.arome_ref)
    .map((arome) => {
      const { valeur, communes } = proximite(trend, arome);
      return {
        arome,
        proximite: Math.round(valeur * 100),
        notesCommunes: communes,
      };
    })
    .filter((a) => a.notesCommunes.length > 0)
    .sort((a, b) => b.proximite - a.proximite)
    .slice(0, 3);

  return {
    source: 'site',
    auCatalogue,
    aDevelopper: null,
    sousTension: false,
    recommandationIa: null,
    delaiMois: auCatalogue ? 1 : 6,
    alternatives,
    pistes: pistes(trend),
  };
}
