/**
 * Photo de profil de chaque tendance : public/images/tendances/<id>.jpg
 * (640 × 640). Les photos des tendances ajoutées depuis l'API Data sont
 * dérivées des visuels de l'équipe design (recadrage, teinte) : voir le
 * README du dossier ; les autres sont des photos libres de Wikimedia
 * Commons (auteurs et licences : README et page À propos).
 */
export const AVEC_PHOTO = new Set([
  'yuzu',
  'serum-peptides',
  'matcha',
  'pistache-gourmande',
  'kombucha',
  'dubai-chocolate',
  'ube',
  'ambroxan',
  'bakuchiol',
  'calamansi',
  'ceramides',
  'chili_crisp',
  'gochujang',
  'harissa',
  'hot_honey',
  'miso',
  'niacinamide',
  'parfum_gourmand',
  'parfum_solide',
  'pdrn',
  'sauce_de_poisson',
  'saveur_fumee',
  'sudachi',
  'tahini',
  'algues_nori',
  'jackfruit',
  'bbq_coreen',
  'yakitori',
  'surimi',
  'conserves_de_poisson',
  'furikake',
  'oud',
  'vanille',
  'hojicha',
  'adaptogenes',
]);

/** Crédits des photos libres de Wikimedia Commons (attribution obligatoire). */
export const CREDITS_PHOTOS: {
  id: string;
  auteur: string;
  licence: string;
  source: string;
}[] = [
  {
    id: 'algues_nori',
    auteur: 'Alice Wiegand (Lyzzy)',
    licence: 'CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Nori.jpg',
  },
  {
    id: 'jackfruit',
    auteur: 'Mullookkaaran',
    licence: 'CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Jackfruit_Flesh.jpg',
  },
  {
    id: 'bbq_coreen',
    auteur: 'Jo Hanshin',
    licence: 'CC0',
    source: 'https://commons.wikimedia.org/wiki/File:Korean_Barbecue,_Pork.jpg',
  },
  {
    id: 'yakitori',
    auteur: 'Francesc Fort',
    licence: 'CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Yakitori_-_Tora.jpg',
  },
  {
    id: 'surimi',
    auteur: 'Rikis',
    licence: 'CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Surimi_crab_sticks.jpg',
  },
  {
    id: 'conserves_de_poisson',
    auteur: 'Pannet',
    licence: 'CC BY-SA 4.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Canned_sardines_with_lemon.jpg',
  },
  {
    id: 'furikake',
    auteur: 'Nissy-KITAQ',
    licence: 'CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Ryoko_no_tomo.JPG',
  },
  {
    id: 'oud',
    auteur: 'Hafizmuar',
    licence: 'CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Agarwood_top_grade.jpg',
  },
  {
    id: 'vanille',
    auteur: 'B.navez, Andrzej 22',
    licence: 'CC BY-SA 3.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Vanilla_6beans_(rot._90_deg.).JPG',
  },
  {
    id: 'hojicha',
    auteur: 'FCartegnie',
    licence: 'CC BY-SA 3.0',
    source: 'https://commons.wikimedia.org/wiki/File:Houjicha.jpg',
  },
  {
    id: 'adaptogenes',
    auteur: 'formulatehealth',
    licence: 'CC BY 2.0',
    source:
      'https://commons.wikimedia.org/wiki/File:Ashwagandha_Powder_and_Root_on_Spoons_-_50191697031.jpg',
  },
  {
    id: 'matcha',
    auteur: 'dungthuyvunguyen',
    licence: 'CC0',
    source:
      'https://commons.wikimedia.org/wiki/File:Matcha_layout_with_leaf,_tea,_and_powder.jpg',
  },
];

export function photo(id: string | undefined): string | null {
  return id && AVEC_PHOTO.has(id) ? `/images/tendances/${id}.jpg` : null;
}
