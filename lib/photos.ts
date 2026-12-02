/**
 * Photo de profil de chaque tendance : public/images/tendances/<id>.jpg
 * (640 × 640). Les photos des tendances ajoutées depuis l'API Data sont
 * dérivées des visuels de l'équipe design (recadrage, teinte) : voir le
 * README du dossier. Une tendance absente de la liste garde sa vignette.
 */
export const AVEC_PHOTO = new Set([
  'yuzu',
  'serum-peptides',
  'matcha',
  'pistache-gourmande',
  'kombucha',
  'dubai-chocolate',
  'ube',
  'algues_nori',
  'ambroxan',
  'bakuchiol',
  'calamansi',
  'ceramides',
  'chili_crisp',
  'gochujang',
  'harissa',
  'hojicha',
  'hot_honey',
  'miso',
  'niacinamide',
  'parfum_gourmand',
  'parfum_solide',
  'pdrn',
  'sauce_de_poisson',
  'sudachi',
  'tahini',
]);

export function photo(id: string | undefined): string | null {
  return id && AVEC_PHOTO.has(id) ? `/images/tendances/${id}.jpg` : null;
}
