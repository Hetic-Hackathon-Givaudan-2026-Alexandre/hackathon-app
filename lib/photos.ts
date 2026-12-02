/**
 * Photo de profil de chaque tendance : public/images/tendances/<id>.jpg
 * (640 × 640, recadrée, teinte retouchée pour quelques-unes). Une tendance
 * absente de la liste garde sa vignette à initiales.
 */
export const AVEC_PHOTO = new Set([
  'agua-fresca',
  'banana-pudding',
  'bubblegum-parfum',
  'caramel-gourmand',
  'cerise-noire',
  'chocolat-malte',
  'creme-cajou',
  'dubai-chocolate',
  'eau-de-riz',
  'figue-lactee',
  'fleur-de-sureau',
  'fraise-girl',
  'gel-nuage',
  'gourmand-plage',
  'goyave-rose',
  'gummies-fonctionnels',
  'hagelslag',
  'kabocha',
  'keto',
  'kombucha',
  'maracuja',
  'matcha',
  'melasse-grenade',
  'musc-propre',
  'myrtille-nordique',
  'noix-torrefiee',
  'papaye-enzymes',
  'pasteque-tajin',
  'pistache-gourmande',
  'poivre-timut',
  'pomme-amour',
  'saveur-cornichon',
  'serum-peptides',
  'sour-candy',
  'swicy',
  'tomate-girl',
  'ube',
  'yuzu',
]);

export function photo(id: string | undefined): string | null {
  return id && AVEC_PHOTO.has(id) ? `/images/tendances/${id}.jpg` : null;
}
