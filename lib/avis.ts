'use client';

import { useSyncExternalStore } from 'react';

/**
 * Mon avis sur une tendance : c'est l'opinion de la personne connectée
 * (Camille), pas un calcul ni une décision de l'IA. Stocké dans le
 * navigateur, comme les favoris (pas de compte).
 */
export type Conseil = 'investir' | 'attendre' | 'non';

export const CONSEILS: Record<Conseil, { libelle: string; court: string }> = {
  investir: { libelle: 'Je conseillerais d’investir', court: 'Investir' },
  attendre: { libelle: 'J’attendrais encore', court: 'Attendre' },
  non: { libelle: 'Je ne conseillerais pas', court: 'Ne pas investir' },
};

export interface Avis {
  conseil: Conseil;
  /** Pourquoi, en une phrase (facultatif) */
  note: string;
  /** Date de l'avis (AAAA-MM-JJ) */
  date: string;
}

type Avises = Record<string, Avis>;

const CLE = 'mes-avis-v1';
const VIDE: Avises = {};
let cache: { brut: string | null; avis: Avises } | null = null;

function lire(): Avises {
  try {
    const brut = window.localStorage.getItem(CLE);
    if (cache && cache.brut === brut) return cache.avis;
    const avis = brut === null ? VIDE : (JSON.parse(brut) as Avises);
    cache = { brut, avis };
    return avis;
  } catch {
    return cache?.avis ?? VIDE;
  }
}

function ecrire(avis: Avises) {
  try {
    window.localStorage.setItem(CLE, JSON.stringify(avis));
  } catch {
    // Stockage indisponible (navigation privée) : l'avis reste en mémoire
    cache = { brut: JSON.stringify(avis), avis };
  }
  window.dispatchEvent(new Event(CLE));
}

function abonner(rappel: () => void) {
  window.addEventListener(CLE, rappel);
  window.addEventListener('storage', rappel);
  return () => {
    window.removeEventListener(CLE, rappel);
    window.removeEventListener('storage', rappel);
  };
}

export function useAvis() {
  const avis = useSyncExternalStore(abonner, lire, () => VIDE);
  const donner = (id: string, conseil: Conseil, note?: string) => {
    const actuel = avis[id];
    // Recliquer sur le même choix retire l'avis
    if (actuel?.conseil === conseil && note === undefined) {
      const reste = { ...avis };
      delete reste[id];
      ecrire(reste);
      return;
    }
    ecrire({
      ...avis,
      [id]: {
        conseil,
        note: note ?? actuel?.note ?? '',
        date: new Date().toISOString().slice(0, 10),
      },
    });
  };
  const noter = (id: string, note: string) => {
    const actuel = avis[id];
    if (actuel) ecrire({ ...avis, [id]: { ...actuel, note } });
  };
  return { avis, donner, noter };
}
