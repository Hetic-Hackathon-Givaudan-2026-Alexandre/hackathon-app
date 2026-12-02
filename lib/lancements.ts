'use client';

import { useSyncExternalStore } from 'react';

/**
 * Lancements : ce que Camille a envoyé aux équipes (Commercial, Création,
 * Achats). Stockés dans le navigateur comme le suivi : rien n'est
 * réellement envoyé, c'est une simulation du parcours.
 */
export interface Lancement {
  date: string;
  equipes: string[];
  brief: string;
  client: string;
  message: string;
  delai: string;
}

export type Lancements = Record<string, Lancement>;

const CLE = 'ti-lancements';
const VIDE: Lancements = {};
let cache: { brut: string | null; valeur: Lancements } | null = null;

function lire(): Lancements {
  try {
    const brut = window.localStorage.getItem(CLE);
    if (cache && cache.brut === brut) return cache.valeur;
    const valeur = brut === null ? VIDE : (JSON.parse(brut) as Lancements);
    cache = { brut, valeur };
    return valeur;
  } catch {
    return cache?.valeur ?? VIDE;
  }
}

function abonner(rappel: () => void) {
  window.addEventListener(CLE, rappel);
  window.addEventListener('storage', rappel);
  return () => {
    window.removeEventListener(CLE, rappel);
    window.removeEventListener('storage', rappel);
  };
}

export function enregistrerLancement(cle: string, l: Lancement) {
  const valeur = { ...lire(), [cle]: l };
  const brut = JSON.stringify(valeur);
  try {
    window.localStorage.setItem(CLE, brut);
  } catch {
    // Stockage indisponible (navigation privée) : on garde en mémoire
  }
  cache = { brut, valeur };
  window.dispatchEvent(new Event(CLE));
}

export function useLancements(): Lancements {
  return useSyncExternalStore(abonner, lire, () => VIDE);
}

export const EQUIPES = [
  {
    id: 'commercial',
    nom: 'Commercial',
    tache: 'Proposer la piste au client',
    outil: 'Salesforce',
  },
  {
    id: 'creation',
    nom: 'Création',
    tache: 'Préparer l’arôme et l’échantillon',
    outil: 'Catalogue d’arômes',
  },
  {
    id: 'achats',
    nom: 'Achats',
    tache: 'Sécuriser la matière première',
    outil: 'Achats',
  },
];

export const DELAIS: [string, string][] = [
  ['semaine', 'Cette semaine'],
  ['quinzaine', 'Sous 15 jours'],
  ['mois', 'Ce mois-ci'],
];

export function dateCourte(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  });
}

export function nomsEquipes(ids: string[]) {
  return EQUIPES.filter((e) => ids.includes(e.id))
    .map((e) => e.nom)
    .join(', ');
}
