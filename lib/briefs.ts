import type { Lancements } from '@/lib/lancements';
import { nomCourt, type Trend } from '@/lib/modele';

/**
 * Briefs clients reçus par Camille. Simulés : en production ils viendraient
 * de Salesforce. Utilisable côté navigateur.
 */
export type StatutBrief = 'À traiter' | 'En cours' | 'Proposé' | 'Répondu';

export interface Brief {
  id: string;
  client: string;
  de: string;
  recu: string;
  demande: string;
  statut: StatutBrief;
}

export const BRIEFS: Brief[] = [
  {
    id: 'b1',
    client: 'Marque de boissons européenne',
    de: 'Léa, commerciale',
    recu: 'Aujourd’hui, 9 h 12',
    demande: 'Boisson pétillante aux agrumes, lancement été 2027',
    statut: 'À traiter',
  },
  {
    id: 'b2',
    client: 'Marque de soins corps',
    de: 'Hugo, compte clé',
    recu: 'Hier',
    demande: 'Note gourmande pour une brume d’été',
    statut: 'En cours',
  },
  {
    id: 'b3',
    client: 'Distributeur, marque propre',
    de: 'Marc, commercial',
    recu: 'Lun. 23 nov.',
    demande: 'Snack sucré-salé pour la rentrée',
    statut: 'Répondu',
  },
  {
    id: 'b4',
    client: 'Groupe de confiserie',
    de: 'Marc, commercial',
    recu: 'Jeu. 19 nov.',
    demande: 'Chocolat à la pistache, Moyen-Orient',
    statut: 'Répondu',
  },
];

export const COULEUR_STATUT: Record<StatutBrief, string> = {
  'À traiter': 'bg-lueur/15 text-lueur',
  'En cours': 'bg-[#3f8cff]/20 text-[#9cc4ff]',
  Proposé: 'bg-[#3f8cff]/20 text-[#9cc4ff]',
  Répondu: 'bg-white/10 text-texte/70',
};

/** Un brief devient « Proposé » dès qu'une tendance lui a été envoyée. */
export function statutBrief(b: Brief, lancements: Lancements): StatutBrief {
  return Object.values(lancements).some((l) => l.brief === b.id)
    ? 'Proposé'
    : b.statut;
}

export function briefDeLaDemande(q?: string | null) {
  return q
    ? (BRIEFS.find((b) => b.demande.toLowerCase() === q.toLowerCase()) ?? null)
    : null;
}

/** Initiales d'un client (« Marque de boissons » → « MB »). */
export function initialesClient(nom: string) {
  return (
    nom
      .split(/[ ,]+/)
      .filter((x) => x.length > 3)
      .slice(0, 2)
      .map((x) => x[0].toUpperCase())
      .join('') || nom.slice(0, 2).toUpperCase()
  );
}

/** La tendance répond-elle au brief ? (mots communs, sans IA) */
export function correspond(t: Trend, b: Brief) {
  const demande = b.demande.toLowerCase();
  const mots = [nomCourt(t), ...t.categories]
    .join(' ')
    .toLowerCase()
    .split(/[^a-zà-ÿ]+/)
    .filter((x) => x.length > 4);
  return mots.some((m) => demande.includes(m.slice(0, 6)));
}
