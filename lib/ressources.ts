/**
 * Où trouver la matière première de chaque tendance : pays producteurs,
 * part approximative de l'offre, régions et saison.
 *
 * SIMULÉ : ordres de grandeur réalistes mais non vérifiés, en attendant
 * les données achats de Givaudan (à déplacer en base, table `sources`).
 */

export interface Producteur {
  pays: string;
  /** Part approximative de l'offre mondiale, en % */
  part: number;
  regions: string;
  saison: string;
  disponibilite: 'elevee' | 'moderee' | 'faible';
}

export interface Ressource {
  /** Ce qui s'achète réellement (fruit, extrait, actif…) */
  matiere: string;
  producteurs: Producteur[];
}

type Ligne = [string, number, string, string, Producteur['disponibilite']];
const r = (matiere: string, lignes: Ligne[]): Ressource => ({
  matiere,
  producteurs: lignes.map(([pays, part, regions, saison, disponibilite]) => ({
    pays,
    part,
    regions,
    saison,
    disponibilite,
  })),
});

const RESSOURCES: Record<string, Ressource> = {
  yuzu: r('Zeste et jus de yuzu', [
    ['JP', 55, 'Kōchi, Tokushima, Ehime', 'novembre-décembre', 'moderee'],
    ['KR', 30, 'Goheung, île de Geoje', 'novembre-décembre', 'moderee'],
    ['CN', 10, 'Sichuan, Hubei', 'octobre-décembre', 'elevee'],
    ['ES', 5, 'Valence (petites cultures)', 'novembre-janvier', 'faible'],
  ]),
  'serum-peptides': r('Peptides de synthèse', [
    ['FR', 35, 'Lyon, Grasse', "toute l'année", 'elevee'],
    ['US', 30, 'New Jersey, Californie', "toute l'année", 'elevee'],
    ['KR', 20, 'Séoul, Incheon', "toute l'année", 'elevee'],
    ['CN', 15, 'Shanghai', "toute l'année", 'elevee'],
  ]),
  matcha: r('Feuilles de thé tencha', [
    ['JP', 70, 'Uji (Kyoto), Nishio (Aichi), Kagoshima', 'avril-mai', 'faible'],
    ['CN', 25, 'Guizhou, Zhejiang', 'avril-juin', 'elevee'],
    ['KR', 5, 'Jeju, Boseong', 'avril-mai', 'moderee'],
  ]),
  'musc-propre': r('Muscs blancs de synthèse', [
    ['CH', 40, 'Genève', "toute l'année", 'elevee'],
    ['DE', 30, 'Holzminden', "toute l'année", 'elevee'],
    ['FR', 30, 'Grasse', "toute l'année", 'elevee'],
  ]),
  swicy: r('Piments et miel', [
    ['MX', 35, 'Chihuahua, Sinaloa', 'juillet-octobre', 'elevee'],
    ['US', 25, 'Nouveau-Mexique (piment), Dakota (miel)', 'été', 'elevee'],
    ['CN', 25, 'Henan, Sichuan', 'été', 'elevee'],
    ['IN', 15, 'Andhra Pradesh', 'janvier-avril', 'elevee'],
  ]),
  'pistache-gourmande': r('Pistaches', [
    ['US', 45, 'Vallée centrale de Californie', 'août-septembre', 'faible'],
    ['IR', 25, 'Kerman, Rafsanjan', 'septembre', 'faible'],
    ['TR', 20, 'Gaziantep', 'août-septembre', 'moderee'],
    ['GR', 5, 'Égine', 'septembre', 'faible'],
    ['IT', 5, 'Bronte (Sicile)', 'septembre (une année sur deux)', 'faible'],
  ]),
  'eau-de-riz': r('Riz fermenté', [
    ['JP', 30, 'Niigata, Akita', 'septembre-octobre', 'elevee'],
    ['KR', 25, 'Gyeonggi', 'septembre-octobre', 'elevee'],
    ['CN', 30, 'Heilongjiang, Jiangsu', 'septembre-novembre', 'elevee'],
    ['TH', 15, 'Isan', 'novembre-décembre', 'elevee'],
  ]),
  kombucha: r('Thé noir et SCOBY', [
    ['CN', 45, 'Yunnan, Fujian', 'mars-octobre', 'elevee'],
    ['IN', 35, 'Assam, Darjeeling', 'mars-novembre', 'elevee'],
    ['US', 20, 'Californie (cultures de SCOBY)', "toute l'année", 'elevee'],
  ]),
  'dubai-chocolate': r('Cacao, pistache, kadaïf', [
    ['CI', 40, 'San-Pédro, Soubré (cacao)', 'octobre-mars', 'faible'],
    ['GH', 20, 'Ashanti (cacao)', 'octobre-mars', 'faible'],
    ['US', 20, 'Californie (pistache)', 'août-septembre', 'faible'],
    ['TR', 20, 'Gaziantep (pistache, kadaïf)', 'août-septembre', 'moderee'],
  ]),
  'poivre-timut': r('Baies de timut', [
    ['NP', 85, 'Salyan, Rukum', 'août-octobre', 'faible'],
    ['IN', 15, 'Uttarakhand', 'septembre', 'faible'],
  ]),
  'fleur-de-sureau': r('Fleurs de sureau', [
    ['GB', 30, 'Kent, Herefordshire', 'mai-juin', 'faible'],
    ['FR', 25, 'Auvergne', 'mai-juin', 'faible'],
    ['DE', 25, 'Bavière', 'mai-juin', 'moderee'],
    ['PL', 20, 'Mazovie', 'mai-juin', 'moderee'],
  ]),
  ube: r('Igname violette', [
    ['PH', 80, 'Bohol, Benguet', 'octobre-janvier', 'moderee'],
    ['VN', 10, 'Delta du Mékong', 'octobre-décembre', 'moderee'],
    ['ID', 10, 'Java', "toute l'année", 'moderee'],
  ]),
  'gel-nuage': r('Bases de gel et parfums de synthèse', [
    ['US', 60, 'New Jersey', "toute l'année", 'elevee'],
    ['FR', 40, 'Grasse', "toute l'année", 'elevee'],
  ]),
  'cerise-noire': r('Cerises douces sombres', [
    ['TR', 40, 'Manisa, Konya', 'juin-juillet', 'elevee'],
    ['US', 30, 'Washington, Oregon', 'juin-août', 'elevee'],
    ['CL', 20, "Région d'O'Higgins", 'novembre-janvier', 'elevee'],
    ['IT', 10, 'Pouilles', 'mai-juin', 'moderee'],
  ]),
  keto: r('Huiles et protéines (MCT, coco, lactosérum)', [
    ['PH', 35, 'Quezon (coco)', "toute l'année", 'elevee'],
    ['ID', 30, 'Sulawesi (coco)', "toute l'année", 'elevee'],
    ['US', 35, 'Wisconsin (lactosérum)', "toute l'année", 'elevee'],
  ]),
  'caramel-gourmand': r('Sucre caramélisé et éthylmaltol', [
    ['BR', 40, 'São Paulo (sucre de canne)', 'avril-novembre', 'elevee'],
    ['FR', 30, 'Grasse (accords)', "toute l'année", 'elevee'],
    ['IN', 30, 'Uttar Pradesh (sucre)', 'novembre-avril', 'elevee'],
  ]),
  'gourmand-plage': r('Vanille et accords salés', [
    ['MG', 75, 'Sava (Sambava, Antalaha)', 'juin-septembre', 'moderee'],
    ['ID', 10, 'Java, Bali', 'mai-août', 'moderee'],
    ['FR', 15, 'Grasse (accords salés)', "toute l'année", 'elevee'],
  ]),
  'fraise-girl': r('Fraises et furanéol', [
    ['ES', 35, 'Huelva', 'février-juin', 'elevee'],
    ['US', 30, 'Californie', 'mars-novembre', 'elevee'],
    ['CN', 20, 'Shandong', 'décembre-mai', 'elevee'],
    ['TR', 15, 'Mersin', 'avril-juin', 'elevee'],
  ]),
  'myrtille-nordique': r('Myrtille sauvage (blåbär)', [
    ['SE', 40, 'Norrland, Dalécarlie', 'juillet-septembre', 'moderee'],
    ['PL', 30, 'Podlachie', 'juillet-août', 'elevee'],
    ['DK', 10, 'Jutland', 'juillet-août', 'moderee'],
    ['CA', 20, 'Québec (bleuet sauvage)', 'août-septembre', 'elevee'],
  ]),
  'sour-candy': r('Acides citrique et malique', [
    ['CN', 60, 'Shandong', "toute l'année", 'elevee'],
    ['US', 25, 'Iowa, Illinois', "toute l'année", 'elevee'],
    ['DE', 15, 'Rhénanie', "toute l'année", 'elevee'],
  ]),
  'gummies-fonctionnels': r('Pectine et actifs (magnésium, ashwagandha)', [
    ['IN', 35, 'Madhya Pradesh (ashwagandha)', 'janvier-mars', 'moderee'],
    ['DE', 30, 'Bavière (pectine)', "toute l'année", 'elevee'],
    ['US', 20, 'Utah, Californie', "toute l'année", 'elevee'],
    ['BR', 15, 'São Paulo (pectine d’agrumes)', 'juin-décembre', 'elevee'],
  ]),
  'bubblegum-parfum': r('Accord bubble-gum (synthèse)', [
    ['FR', 50, 'Grasse', "toute l'année", 'elevee'],
    ['CH', 30, 'Genève, Vernier', "toute l'année", 'elevee'],
    ['US', 20, 'New Jersey', "toute l'année", 'elevee'],
  ]),
  'figue-lactee': r('Absolue de feuille de figuier', [
    ['FR', 35, 'Provence', 'juillet-septembre', 'moderee'],
    ['TR', 35, 'Aydın, Izmir', 'août-septembre', 'elevee'],
    ['IT', 20, 'Pouilles, Calabre', 'août-septembre', 'moderee'],
    ['GR', 10, 'Kalamata', 'août-septembre', 'moderee'],
  ]),
  'melasse-grenade': r('Grenade (jus concentré)', [
    ['IR', 40, 'Saveh, Ferdows', 'septembre-novembre', 'moderee'],
    ['TR', 30, 'Antalya, Mersin', 'septembre-novembre', 'elevee'],
    ['IN', 20, 'Maharashtra', 'décembre-mars', 'elevee'],
    ['LB', 10, 'Bekaa', 'septembre-octobre', 'faible'],
  ]),
  'goyave-rose': r('Goyave rose (purée)', [
    ['IN', 40, 'Uttar Pradesh, Bihar', 'août-janvier', 'elevee'],
    ['BR', 30, 'Pernambouc, São Paulo', "toute l'année", 'elevee'],
    ['MX', 20, 'Aguascalientes', 'octobre-février', 'moderee'],
    ['PH', 10, 'Luzon', 'juillet-octobre', 'moderee'],
  ]),
  'agua-fresca': r('Fruits frais (goyave, pastèque, hibiscus)', [
    ['MX', 60, 'Michoacán, Jalisco', "toute l'année", 'elevee'],
    ['US', 25, 'Californie (pastèque)', 'juin-septembre', 'elevee'],
    ['CO', 15, 'Santander', "toute l'année", 'elevee'],
  ]),
  'papaye-enzymes': r('Papaïne (latex de papaye)', [
    ['IN', 45, 'Karnataka, Andhra Pradesh', "toute l'année", 'elevee'],
    ['BR', 25, 'Bahia, Espírito Santo', "toute l'année", 'elevee'],
    ['TH', 15, 'Isan', "toute l'année", 'moderee'],
    ['MX', 15, 'Veracruz, Oaxaca', "toute l'année", 'moderee'],
  ]),
  'tomate-girl': r('Feuille de tomate (absolue et synthèse)', [
    ['IT', 40, 'Émilie-Romagne', 'juin-septembre', 'moderee'],
    ['FR', 35, 'Grasse (accords)', "toute l'année", 'elevee'],
    ['ES', 25, 'Murcie, Almería', 'mai-octobre', 'elevee'],
  ]),
  'saveur-cornichon': r('Concombre, aneth et vinaigre', [
    ['IN', 35, 'Karnataka (cornichons)', "toute l'année", 'elevee'],
    ['PL', 25, 'Mazovie', 'juillet-septembre', 'elevee'],
    ['US', 25, 'Michigan, Caroline du Nord', 'juin-septembre', 'elevee'],
    ['DE', 15, 'Spreewald', 'juillet-septembre', 'moderee'],
  ]),
  kabocha: r('Courge kabocha', [
    ['NZ', 40, 'Hawke’s Bay (export vers le Japon)', 'février-mai', 'moderee'],
    ['JP', 35, 'Hokkaidō', 'août-octobre', 'moderee'],
    ['MX', 25, 'Sonora', 'novembre-mars', 'elevee'],
  ]),
  'banana-pudding': r('Banane et vanille', [
    ['EC', 40, 'El Oro, Guayas', "toute l'année", 'elevee'],
    ['PH', 25, 'Mindanao', "toute l'année", 'elevee'],
    ['CO', 20, 'Urabá', "toute l'année", 'elevee'],
    ['MG', 15, 'Sava (vanille)', 'juin-août', 'faible'],
  ]),
  'pomme-amour': r('Pommes et sucre caramélisé', [
    ['CN', 45, 'Shaanxi, Shandong', 'septembre-novembre', 'elevee'],
    ['US', 25, 'État de Washington', 'août-novembre', 'elevee'],
    ['PL', 20, 'Grójec', 'septembre-octobre', 'elevee'],
    ['FR', 10, 'Val de Loire', 'septembre-octobre', 'elevee'],
  ]),
  'creme-cajou': r('Noix de cajou', [
    ['CI', 40, 'Korhogo, Bondoukou', 'février-mai', 'moderee'],
    ['IN', 30, 'Kerala, Goa', 'février-mai', 'moderee'],
    ['VN', 30, 'Bình Phước (transformation)', 'février-mai', 'elevee'],
  ]),
  'noix-torrefiee': r('Noix (cerneaux)', [
    ['CN', 45, 'Yunnan, Xinjiang', 'septembre-octobre', 'elevee'],
    ['US', 30, 'Vallée centrale de Californie', 'septembre-novembre', 'elevee'],
    ['FR', 10, 'Périgord, Grenoble', 'septembre-octobre', 'moderee'],
    ['CL', 15, 'Maule', 'mars-mai', 'elevee'],
  ]),
  hagelslag: r('Cacao', [
    ['CI', 45, 'San-Pédro, Soubré', 'octobre-mars', 'faible'],
    ['GH', 20, 'Ashanti, Western', 'octobre-mars', 'faible'],
    ['NL', 20, 'Amsterdam (broyage)', "toute l'année", 'moderee'],
    ['EC', 15, 'Manabí', 'mars-juin', 'moderee'],
  ]),
  'chocolat-malte': r('Malt d’orge et cacao', [
    ['GB', 35, 'Norfolk (orge)', 'juillet-août', 'elevee'],
    ['DE', 25, 'Bavière (malterie)', "toute l'année", 'elevee'],
    ['AU', 20, 'Australie-Méridionale', 'novembre-décembre', 'elevee'],
    ['CI', 20, 'San-Pédro (cacao)', 'octobre-mars', 'faible'],
  ]),
  maracuja: r('Fruit de la passion (pulpe)', [
    ['BR', 45, 'Bahia, Ceará', "toute l'année", 'elevee'],
    ['EC', 25, 'Los Ríos', "toute l'année", 'moderee'],
    ['CO', 15, 'Huila', "toute l'année", 'moderee'],
    ['PE', 15, 'Lambayeque', 'janvier-juin', 'moderee'],
  ]),
  'pasteque-tajin': r('Pastèque, citron vert et piment', [
    ['MX', 40, 'Sonora, Jalisco', "toute l'année", 'elevee'],
    ['US', 30, 'Floride, Texas', 'mai-septembre', 'elevee'],
    ['ES', 15, 'Almería', 'mai-août', 'elevee'],
    ['TR', 15, 'Adana', 'juin-août', 'elevee'],
  ]),
};

/** Producteurs de la matière première d'une tendance (triés par part). */
export function ressource(id: string): Ressource | null {
  const res = RESSOURCES[id];
  if (!res) return null;
  return {
    ...res,
    producteurs: res.producteurs
      .filter((p) => p.part > 0)
      .sort((a, b) => b.part - a.part),
  };
}
