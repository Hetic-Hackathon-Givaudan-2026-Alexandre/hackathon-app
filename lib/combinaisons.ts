/**
 * Combinaisons de tendances : quelle autre tendance associer à celle-ci pour
 * créer un produit NOUVEAU (ex. yuzu × pandan → boisson pétillante) ?
 * D'abord l'innovation (accord inédit, moment de consommation), ensuite
 * l'avantage matière (diluer une matière rare dans une matière disponible).
 *
 * Calcul déterministe, sans IA : familles de notes complémentaires, marchés
 * en commun et dynamique de la tendance partenaire. Utilisable côté navigateur.
 */
import { direction } from '@/lib/indicateurs';
import { etat, type Metier, type Trend } from '@/lib/modele';
import { nomPays } from '@/lib/pays';
import { ressource } from '@/lib/ressources';

const FAMILLES: Record<string, string[]> = {
  agrume: ['agrume', 'zesté', 'acidulé'],
  floral: ['floral', 'miellé'],
  gourmand: [
    'gourmand',
    'caramélisé',
    'vanillé',
    'lacté',
    'chocolat',
    'pistache',
    'noisette',
    'grillé',
    'sucré',
    'bonbon',
  ],
  epice: ['épicé', 'pimenté', 'cuiré', 'fumé'],
  vegetal: ['végétal', 'herbacé', 'thé', 'vert', 'céréale'],
  fruite: ['fruité', 'baie', 'exotique', 'frais', 'rouge'],
  umami: ['umami', 'fermenté', 'salé', 'gras'],
  soin: ['soin', 'propre', 'doux', 'musqué', 'marin', 'santé', 'protéiné'],
  boise: ['boisé', 'japonais'],
};

/** Ce que l'accord apporte de nouveau, par paire de familles. */
const INNOVATIONS: Record<string, string> = {
  'agrume+floral': 'une fraîcheur florale encore rare en rayon',
  'agrume+vegetal': 'un duo frais et végétal, entre thé et zeste',
  'agrume+gourmand': 'un agrume adouci, version dessert',
  'agrume+epice':
    'un agrume qui pique : le sucré-acidulé-piquant attendu en 2026',
  'agrume+umami': 'un acidulé-salé, encore rare hors d’Asie',
  'agrume+fruite': 'un fruité plus vif et plus adulte',
  'agrume+soin': 'un soin frais et vitaminé',
  'fruite+epice': 'le sucré-piquant (« fricy ») qui monte',
  'gourmand+epice': 'un dessert relevé, sucré-épicé',
  'gourmand+fruite': 'une gourmandise fruitée et plus légère',
  'gourmand+umami': 'le sucré-salé (« swalty ») encore peu exploité',
  'gourmand+vegetal': 'une gourmandise végétale, moins sucrée',
  'gourmand+floral': 'un dessert floral premium',
  'gourmand+boise': 'un gourmand chaud et boisé',
  'floral+fruite': 'un fruité floral, frais et parfumé',
  'floral+vegetal': 'une infusion florale et verte',
  'floral+soin': 'un soin parfumé et apaisant',
  'floral+epice': 'un floral épicé, plus adulte',
  'umami+epice': 'une sauce fermentée et relevée',
  'umami+vegetal': 'un végétal umami, façon cuisine japonaise',
  'vegetal+soin': 'un soin végétal et apaisant',
  'fruite+soin': 'un soin fruité et sensoriel',
  'epice+boise': 'un accord chaud et ambré',
  'vegetal+fruite': 'un smoothie vert fruité',
};

/** Moment de consommation visé, selon le type de produit. */
function moment(concept: string) {
  if (/^Boisson/.test(concept)) return 'Apéritif sans alcool, été';
  if (/^Thé glacé/.test(concept)) return "Pause de l'après-midi";
  if (/^Pâtisserie/.test(concept)) return 'Dessert et goûter';
  if (/^Sauce/.test(concept)) return 'Street food, plats à partager';
  if (/^Parfum gourmand/.test(concept)) return 'Parfum du quotidien, brume';
  if (/^Accord/.test(concept)) return 'Parfum fin';
  if (/^Sérum/.test(concept)) return 'Routine du soir';
  if (/^Brume/.test(concept)) return 'Routine du matin';
  return 'Snacking';
}

/** Disponibilité moyenne de la matière (1 élevée, 0,2 faible). */
function disponibilite(t: Trend) {
  const r = ressource(t.id);
  if (!r) return 0.6;
  const poids = { elevee: 1, moderee: 0.6, faible: 0.2 } as const;
  return (
    r.producteurs.reduce((s, p) => s + poids[p.disponibilite] * p.part, 0) / 100
  );
}

const NOM_FAMILLE: Record<string, string> = {
  agrume: 'la fraîcheur acidulée',
  floral: 'le floral',
  gourmand: 'la gourmandise',
  epice: 'le piquant',
  vegetal: 'le végétal',
  fruite: 'le fruité',
  umami: "l'umami",
  soin: 'la douceur soin',
  boise: 'le boisé',
};

/** Paires de familles qui se complètent (0 à 1). */
const COMPLEMENTS: Record<string, number> = {
  'agrume+floral': 0.9,
  'agrume+vegetal': 0.85,
  'agrume+gourmand': 0.72,
  'agrume+epice': 0.8,
  'agrume+umami': 0.7,
  'agrume+fruite': 0.7,
  'agrume+soin': 0.65,
  'fruite+epice': 0.88,
  'gourmand+epice': 0.82,
  'gourmand+fruite': 0.8,
  'gourmand+umami': 0.76,
  'gourmand+vegetal': 0.82,
  'gourmand+floral': 0.75,
  'gourmand+boise': 0.8,
  'floral+fruite': 0.8,
  'floral+vegetal': 0.75,
  'floral+soin': 0.8,
  'floral+epice': 0.7,
  'umami+epice': 0.86,
  'umami+vegetal': 0.7,
  'vegetal+soin': 0.8,
  'fruite+soin': 0.65,
  'epice+boise': 0.8,
  'vegetal+fruite': 0.68,
};

function familles(t: Trend) {
  const f = new Set<string>();
  for (const n of t.notes) {
    for (const [fam, notes] of Object.entries(FAMILLES)) {
      if (notes.includes(n)) f.add(fam);
    }
  }
  return [...f];
}

function meilleurComplement(a: string[], b: string[]) {
  let best = { valeur: 0.35, fa: a[0], fb: b[0] };
  for (const fa of a) {
    for (const fb of b) {
      const v = COMPLEMENTS[`${fa}+${fb}`] ?? COMPLEMENTS[`${fb}+${fa}`] ?? 0;
      if (v > best.valeur) best = { valeur: v, fa, fb };
    }
  }
  return best;
}

/** Métiers que l'on peut marier (aliment + parfum = parfum gourmand, etc.). */
const ACCORDS: Record<Metier, Metier[]> = {
  taste: ['taste', 'fragrance'],
  fragrance: ['fragrance', 'taste', 'beauty'],
  beauty: ['beauty', 'fragrance'],
};

const court = (t: Trend) => t.nom.split(' :')[0].split(' (')[0];

function concept(a: Trend, b: Trend) {
  const cats = [...a.categories, ...b.categories].join(' ').toLowerCase();
  const na = court(a).toLowerCase();
  const nb = court(b).toLowerCase();
  const metiers = new Set([a.metier, b.metier]);
  if (metiers.has('beauty') && metiers.has('fragrance'))
    return { titre: `Brume soin ${na} & ${nb}`, metier: 'beauty' as Metier };
  if (metiers.has('beauty'))
    return { titre: `Sérum ${na} + ${nb}`, metier: 'beauty' as Metier };
  if (metiers.has('fragrance') && metiers.has('taste'))
    return {
      titre: `Parfum gourmand ${na} & ${nb}`,
      metier: 'fragrance' as Metier,
    };
  if (metiers.has('fragrance'))
    return { titre: `Accord ${na} – ${nb}`, metier: 'fragrance' as Metier };
  if (/thé/.test(cats))
    return { titre: `Thé glacé ${na}-${nb}`, metier: 'taste' as Metier };
  if (/boissons|café/.test(cats))
    return {
      titre: `Boisson pétillante ${na}-${nb}`,
      metier: 'taste' as Metier,
    };
  if (/pâtisserie|confiserie|chocolat/.test(cats))
    return { titre: `Pâtisserie ${na} & ${nb}`, metier: 'taste' as Metier };
  if (/sauces|plats|street|grillades|épices/.test(cats))
    return { titre: `Sauce ${na}-${nb}`, metier: 'taste' as Metier };
  return { titre: `Création ${na} × ${nb}`, metier: 'taste' as Metier };
}

export type Priorite = 'innover' | 'approvisionnement' | 'cout';

export interface Combinaison {
  partenaire: Trend;
  /** Nouveauté de l'accord, de 0 à 100 */
  nouveaute: number;
  /** Ce que l'accord apporte de nouveau */
  innovation: string;
  /** Moment de consommation visé */
  moment: string;
  /** Avantage côté matière première (bénéfice secondaire) */
  avantageMatiere: string;
  /** Facilité d'approvisionnement de la tendance associée, de 0 à 100 */
  approvisionnement: number;
  /** Intérêt pour réduire le coût (matière rare diluée), de 0 à 100 */
  economie: number;
  /** Compatibilité de 0 à 100 */
  compatibilite: number;
  /** Potentiel du produit combiné (score moyen + synergie), sur 100 */
  potentiel: number;
  concept: string;
  metier: Metier;
  raisons: string[];
  idee: string;
  marchesCommuns: string[];
}

/**
 * Les meilleures tendances à associer à `trend`. Par défaut, priorité à
 * l'innovation ; on peut aussi trier pour sécuriser l'approvisionnement ou
 * réduire le coût de la matière.
 */
export function combinaisons(
  trend: Trend,
  toutes: Trend[],
  nombre = 4,
  priorite: Priorite = 'innover',
) {
  const fa = familles(trend);
  const dispoA = disponibilite(trend);
  const resultats: Combinaison[] = [];
  for (const b of toutes) {
    if (b.id === trend.id || !ACCORDS[trend.metier].includes(b.metier))
      continue;
    if (etat(b.score) === 'buzz') continue; // pas d'association avec un simple buzz
    const fb = familles(b);
    const comp = meilleurComplement(fa, fb);
    const communes = trend.notes.filter((n) => b.notes.includes(n));
    const partage = Math.min(1, communes.length / 2);
    const marches = trend.pays.filter((p) => b.pays.includes(p));
    const recouvrement =
      marches.length / Math.max(1, Math.min(trend.pays.length, b.pays.length));
    const sens = direction(b);
    const elan = sens === 'hausse' ? 1 : sens === 'stable' ? 0.6 : 0.2;
    const compat =
      0.45 * comp.valeur + 0.15 * partage + 0.25 * recouvrement + 0.15 * elan;
    const { titre, metier } = concept(trend, b);
    const cle = `${comp.fa}+${comp.fb}`;
    const inverse = `${comp.fb}+${comp.fa}`;
    const nouveaute =
      0.6 * comp.valeur +
      0.25 * (1 - partage) +
      0.15 * (sens === 'hausse' && direction(trend) !== 'baisse' ? 1 : 0.4);
    const dispoB = disponibilite(b);
    const matiereA = ressource(trend.id)?.matiere.toLowerCase();
    const avantageMatiere =
      dispoA < 0.55 && dispoB > dispoA
        ? `Moins de ${matiereA ?? court(trend).toLowerCase()} (matière tendue), complétée par ${court(b).toLowerCase()}, plus facile à trouver`
        : dispoB >= 0.8
          ? `${court(b)} : matière facile à sourcer`
          : `Matière de ${court(b).toLowerCase()} à sécuriser avec les achats`;
    const raisons = [
      `${capital(NOM_FAMILLE[comp.fa] ?? 'les notes')} de ${court(trend).toLowerCase()} + ${NOM_FAMILLE[comp.fb] ?? 'les notes'} de ${court(b).toLowerCase()}`,
    ];
    if (marches.length)
      raisons.push(
        `Marchés en commun : ${marches.slice(0, 3).map(nomPays).join(', ')}`,
      );
    if (sens === 'hausse') raisons.push(`${court(b)} est en hausse`);
    if (communes.length)
      raisons.push(`Notes partagées : ${communes.join(', ')}`);
    resultats.push({
      partenaire: b,
      nouveaute: Math.round(Math.min(0.99, nouveaute) * 100),
      innovation:
        INNOVATIONS[cle] ?? INNOVATIONS[inverse] ?? 'un accord encore inédit',
      moment: moment(titre),
      avantageMatiere,
      approvisionnement: Math.round(dispoB * 100),
      economie: Math.round(
        Math.min(1, 0.6 * dispoB + 0.4 * (1 - dispoA)) * 100,
      ),
      compatibilite: Math.round(Math.min(0.99, compat) * 100),
      // Scores sur l'échelle de l'équipe Data (durable dès 35) ramenés sur 100
      potentiel: Math.round(
        Math.min(99, ((trend.score + b.score) / 2) * 1.4 + compat * 15),
      ),
      concept: titre,
      metier,
      raisons,
      idee: `${capital(NOM_FAMILLE[comp.fa] ?? 'Le profil')} du ${court(trend).toLowerCase()} rencontre ${NOM_FAMILLE[comp.fb] ?? 'le profil'} du ${court(b).toLowerCase()}${marches.length ? `, deux tendances qui montent déjà en ${nomPays(marches[0])}` : ''}.`,
      marchesCommuns: marches,
    });
  }
  const critere = (c: Combinaison) =>
    priorite === 'innover'
      ? 0.6 * c.nouveaute + 0.4 * c.compatibilite
      : priorite === 'approvisionnement'
        ? 0.6 * c.approvisionnement + 0.4 * c.compatibilite
        : 0.6 * c.economie + 0.4 * c.compatibilite;
  return resultats
    .sort((x, y) => critere(y) - critere(x) || y.potentiel - x.potentiel)
    .slice(0, nombre);
}

function capital(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
