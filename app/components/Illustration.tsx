'use client';

import { useState } from 'react';
import { photo } from '@/lib/photos';

/**
 * Vignette d'une tendance : un carré teinté de la couleur de l'ingrédient,
 * avec ses initiales, à la manière d'un tableau périodique. Sobre, lisible à
 * toutes les tailles, sans photo ni dessin.
 */

interface Agrume {
  forme: 'agrume';
  clair: string;
  base: string;
  ombre: string;
  chair: string;
  /** Bosselage de la peau (0 lisse à 1 très bosselé) */
  relief: number;
  feuille?: boolean;
  aplati?: number;
}
interface Autre {
  forme:
    | 'bol'
    | 'carre'
    | 'fleur'
    | 'flacon'
    | 'graines'
    | 'fruit'
    | 'baies'
    | 'feuille';
  clair: string;
  base: string;
  ombre: string;
}
type Recette = Agrume | Autre;

const RECETTES: [RegExp, Recette][] = [
  // Ajouts : tendances 2025-2026 (testées avant les règles générales)
  [
    /cassis/i,
    { forme: 'baies', clair: '#8a6bd1', base: '#3b1f63', ombre: '#12061f' },
  ],
  [
    /cerise/i,
    { forme: 'baies', clair: '#ff6b7d', base: '#8c0f24', ombre: '#2e0309' },
  ],
  [
    /framboise/i,
    { forme: 'baies', clair: '#ff8fa3', base: '#d41e4a', ombre: '#5a0619' },
  ],
  [
    /fraise/i,
    { forme: 'fruit', clair: '#ff8a80', base: '#e3202f', ombre: '#5c0710' },
  ],
  [
    /calamansi/i,
    {
      forme: 'agrume',
      clair: '#d8f08a',
      base: '#7fb526',
      ombre: '#2f520c',
      chair: '#ffd166',
      relief: 0.4,
      feuille: true,
      aplati: 0.92,
    },
  ],
  [
    /caviar/i,
    {
      forme: 'agrume',
      clair: '#c3e88a',
      base: '#4e8a2a',
      ombre: '#1a3a0b',
      chair: '#e7f7b4',
      relief: 0.5,
      feuille: false,
    },
  ],
  [
    /pandan|centella|cica|cbd|yerba/i,
    { forme: 'feuille', clair: '#9be15d', base: '#2f8a2a', ombre: '#0d3b10' },
  ],
  [
    /hibiscus/i,
    { forme: 'fleur', clair: '#ff7a9a', base: '#c2124a', ombre: '#4a0518' },
  ],
  [
    /osmanthus/i,
    { forme: 'fleur', clair: '#ffd27a', base: '#f29a2e', ombre: '#7a3f05' },
  ],
  [
    /oranger/i,
    { forme: 'fleur', clair: '#ffffff', base: '#f4efe0', ombre: '#a39b84' },
  ],
  [
    /dragon/i,
    { forme: 'fruit', clair: '#ff9ad5', base: '#e0218a', ombre: '#5e0636' },
  ],
  [
    /miel/i,
    { forme: 'bol', clair: '#ffd166', base: '#e08e0b', ombre: '#6b3a02' },
  ],
  [
    /gochujang|birria/i,
    { forme: 'bol', clair: '#ff7b54', base: '#b5281c', ombre: '#4a0a05' },
  ],
  [
    /latte|café/i,
    { forme: 'bol', clair: '#f3dfc1', base: '#b88a5a', ombre: '#4a3018' },
  ],
  [
    /cheesecake|caramel|suif|beurre|bonbon|keto/i,
    { forme: 'carre', clair: '#ffe0a3', base: '#d9963a', ombre: '#6b3e0e' },
  ],
  [
    /tamarin|suya|sumac|safran|fibre|koji/i,
    { forme: 'graines', clair: '#e8b48a', base: '#a3542a', ombre: '#4a1e08' },
  ],
  [
    /avoine/i,
    { forme: 'flacon', clair: '#fff4dc', base: '#e3cfa3', ombre: '#7a6a45' },
  ],
  [
    /oud|plage/i,
    { forme: 'flacon', clair: '#f0c38a', base: '#9a5a26', ombre: '#3a1c08' },
  ],
  [
    /pdrn|saumon/i,
    { forme: 'flacon', clair: '#ffd0c4', base: '#f08a74', ombre: '#6e2a1c' },
  ],
  [
    /spicule|glass/i,
    { forme: 'flacon', clair: '#d6fbff', base: '#6fd3e0', ombre: '#1e5961' },
  ],
  [
    /exosome|glucane/i,
    { forme: 'flacon', clair: '#e6d6ff', base: '#9a7ae0', ombre: '#3a2266' },
  ],
  [
    /chevelu/i,
    { forme: 'flacon', clair: '#d9f5c9', base: '#6cb35a', ombre: '#22461a' },
  ],
  [
    /sudachi/i,
    {
      forme: 'agrume',
      clair: '#c9ef7a',
      base: '#5fa828',
      ombre: '#1f4a10',
      chair: '#e9f5b4',
      relief: 0.35,
      feuille: true,
    },
  ],
  [
    /combava|kaffir/i,
    {
      forme: 'agrume',
      clair: '#a9d76a',
      base: '#3f7d1f',
      ombre: '#173a0b',
      chair: '#dcefa4',
      relief: 1,
      feuille: true,
    },
  ],
  [
    /bergamote/i,
    {
      forme: 'agrume',
      clair: '#f2f59a',
      base: '#b7c93a',
      ombre: '#5b6a14',
      chair: '#f6f3b8',
      relief: 0.45,
      feuille: true,
    },
  ],
  [
    /meyer/i,
    {
      forme: 'agrume',
      clair: '#fff2a6',
      base: '#f5c52a',
      ombre: '#9c6a07',
      chair: '#fde9a0',
      relief: 0.3,
      feuille: true,
    },
  ],
  [
    /clémentine|clementine|mandarine/i,
    {
      forme: 'agrume',
      clair: '#ffd08a',
      base: '#f28a1c',
      ombre: '#9a3e05',
      chair: '#ffbf6e',
      relief: 0.35,
      feuille: true,
      aplati: 0.9,
    },
  ],
  [
    /citron/i,
    {
      forme: 'agrume',
      clair: '#fff6a8',
      base: '#f2d62b',
      ombre: '#98800a',
      chair: '#fbf0a6',
      relief: 0.35,
      feuille: true,
    },
  ],
  [
    /yuzu|agrume/i,
    {
      forme: 'agrume',
      clair: '#ffe98a',
      base: '#f6b81c',
      ombre: '#9a5c04',
      chair: '#fde39a',
      relief: 0.75,
      feuille: true,
    },
  ],
  [
    /matcha|thé|sencha/i,
    { forme: 'bol', clair: '#b9e07a', base: '#6aa52e', ombre: '#2b4a12' },
  ],
  [
    /chocolat|cacao/i,
    { forme: 'carre', clair: '#9a6a48', base: '#5b3420', ombre: '#2a160b' },
  ],
  [
    /pistache/i,
    { forme: 'graines', clair: '#d9eaa0', base: '#97b852', ombre: '#4b5e22' },
  ],
  [
    /poivre|timut/i,
    { forme: 'graines', clair: '#f08a6a', base: '#b33d2a', ombre: '#4d140c' },
  ],
  [
    /sureau|fleur/i,
    { forme: 'fleur', clair: '#fffbe8', base: '#efe7c4', ombre: '#9b9370' },
  ],
  [
    /sérum|serum|peptide|musc|gel|riz|kombucha|cologne/i,
    { forme: 'flacon', clair: '#cfe8ff', base: '#7fb1de', ombre: '#2e4a66' },
  ],
  [
    /ube|violet/i,
    { forme: 'fruit', clair: '#c8a0f0', base: '#7a3fb8', ombre: '#2f1050' },
  ],
  [
    /swicy|piment|mangue/i,
    { forme: 'fruit', clair: '#ffb36a', base: '#ef5a1f', ombre: '#7a1d06' },
  ],
];

const DEFAUT: Recette = {
  forme: 'fruit',
  clair: '#e9f3c8',
  base: '#9fbf5a',
  ombre: '#41551c',
};

export function recette(nom: string): Recette {
  return RECETTES.find(([r]) => r.test(nom))?.[1] ?? DEFAUT;
}

const MOTS_VIDES = new Set([
  'de',
  'du',
  'des',
  'la',
  'le',
  'les',
  'aux',
  'au',
  'et',
  '&',
  'à',
]);

/** « Dubai chocolate » → « Dc », « Yuzu » → « Yu ». */
export function initiales(nom: string) {
  const mots = nom
    .replace(/[«»"'’()]/g, ' ')
    .split(/[\s-]+/)
    .filter((m) => m && !MOTS_VIDES.has(m.toLowerCase()));
  // Sigle en tête (« PDRN ») : on garde ses deux premières lettres
  if (mots[0] && /^[A-Z]{2,}$/.test(mots[0])) return mots[0].slice(0, 2);
  if (mots.length >= 2)
    return mots[0][0].toUpperCase() + mots[1][0].toLowerCase();
  const m = mots[0] ?? nom;
  return m[0].toUpperCase() + (m[1] ?? '').toLowerCase();
}

/**
 * Photo de la tendance si elle existe (liste dans lib/photos.ts),
 * sinon une vignette teintée avec les initiales.
 */
export default function Illustration({
  id,
  nom,
  className = 'h-20 w-20',
}: {
  id?: string;
  nom: string;
  className?: string;
}) {
  const src = photo(id);
  const [sansPhoto, setSansPhoto] = useState(!src);
  if (!sansPhoto && src) {
    return (
      <span
        aria-hidden="true"
        className={`relative inline-block shrink-0 overflow-hidden rounded-xl bg-nuit ring-1 ring-white/20 shadow-[0_8px_24px_-10px_rgb(63_140_255/0.6)] ${className}`}
      >
        <img
          // Image déjà en erreur avant l'hydratation : onError n'a pas été entendu
          ref={(i) => {
            if (i?.complete && i.naturalWidth === 0) setSansPhoto(true);
          }}
          src={src}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setSansPhoto(true)}
        />
      </span>
    );
  }
  return <Vignette nom={nom} className={className} />;
}

/** Vignette en verre bleu, initiales en dégradé blanc (identité « nuit bleue »). */
function Vignette({ nom, className }: { nom: string; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-block shrink-0 overflow-hidden rounded-xl ${className}`}
      style={{
        border: '1px solid transparent',
        background:
          'radial-gradient(circle at 50% 120%, rgb(63 140 255 / 0.55), transparent 70%) padding-box, linear-gradient(160deg, rgb(26 40 70 / 0.9), rgb(5 9 18 / 0.95)) padding-box, linear-gradient(170deg, rgb(255 255 255 / 0.35), rgb(255 255 255 / 0.05) 50%, rgb(110 170 255 / 0.45)) border-box',
      }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <linearGradient id="vignette-texte" x1="0" y1="0" x2="0" y2="1">
            <stop offset="20%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#9fb4d4" />
          </linearGradient>
        </defs>
        <text
          x="50"
          y="53"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="38"
          fontWeight="500"
          letterSpacing="-2"
          fill="url(#vignette-texte)"
        >
          {initiales(nom)}
        </text>
      </svg>
    </span>
  );
}
