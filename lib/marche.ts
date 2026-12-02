/**
 * Réponse au jury : « les tendances ne sont-elles pas mondiales en 2026 ? »
 * Le signal naît souvent sur les grandes plateformes (mondial), mais
 * l'adoption reste décalée d'un pays à l'autre (goûts, réglementation,
 * matière première). Ce module estime :
 * - la part mondiale / locale du signal ;
 * - le prochain marché où la tendance a le plus de chances d'arriver, et quand.
 *
 * SIMULÉ et déterministe (calculé à partir des tendances déjà connues),
 * utilisable dans le navigateur. À remplacer par un modèle de l'équipe Data.
 */
import { direction, emergences } from '@/lib/indicateurs';
import type { Trend } from '@/lib/modele';
import { nomPays, PAYS } from '@/lib/pays';
import { VILLES } from '@/lib/villes';

/** Part du signal venant des grandes plateformes mondiales (estimée). */
export function signalMondial(trend: Trend) {
  const viral = trend.categories.some((c) =>
    /réseaux sociaux|tiktok|k-beauty/i.test(c),
  );
  const mondial = Math.round(
    Math.min(
      88,
      Math.max(
        22,
        22 +
          trend.diffusion * 0.42 +
          (trend.pays.length - 1) * 4 +
          (viral ? 10 : 0),
      ),
    ),
  );
  return { mondial, local: 100 - mondial };
}

/** Taille approximative d'un marché : nombre de grandes villes suivies. */
const TAILLE = new Map<string, number>();
for (const [pays] of VILLES) TAILLE.set(pays, (TAILLE.get(pays) ?? 0) + 1);
const TAILLE_MAX = Math.max(...TAILLE.values());

export interface ProchainMarche {
  pays: string;
  /** Probabilité estimée d'adoption, en % */
  probabilite: number;
  delaiMin: number;
  delaiMax: number;
  raison: string;
}

/** Délai moyen (en mois) entre l'arrivée de la tendance dans deux pays. */
function rythme(trend: Trend) {
  const e = emergences(trend).map((x) => x.mois);
  const ecarts = e
    .slice(1)
    .map((m, i) => m - e[i])
    .filter((x) => x > 0);
  if (!ecarts.length) return 5;
  const moyen = ecarts.reduce((a, b) => a + b, 0) / ecarts.length;
  // Les plateformes accélèrent la diffusion : on borne entre 2 et 8 mois
  return Math.min(8, Math.max(2, moyen / 3));
}

/** Les pays où la tendance a le plus de chances d'arriver ensuite. */
export function prochainsMarches(
  trend: Trend,
  toutes: Trend[],
  nombre = 3,
): ProchainMarche[] {
  const regions = trend.pays.map((p) => PAYS[p]?.region);
  const candidats = Object.keys(PAYS).filter((p) => !trend.pays.includes(p));
  const baisse = direction(trend) === 'baisse';
  const r = rythme(trend);

  const notes = (p: string): { valeur: number; exemple: Trend | undefined } => {
    // Affinité : des tendances proches (notes communes) y ont déjà pris
    let valeur = 0;
    let exemple: Trend | undefined;
    for (const u of toutes) {
      if (u.id === trend.id || !u.pays.includes(p)) continue;
      const communes = u.notes.filter((n) => trend.notes.includes(n)).length;
      const v = communes ? 0.6 + communes * 0.2 : 0.15;
      valeur += v;
      if (communes && (!exemple || u.score > exemple.score)) exemple = u;
    }
    return { valeur, exemple };
  };

  const bruts = candidats.map((p) => {
    const { valeur, exemple } = notes(p);
    const voisins = trend.pays.filter(
      (x) => PAYS[x]?.region === PAYS[p].region,
    );
    const proximite =
      regions.filter((g) => g === PAYS[p].region).length / regions.length;
    const taille = (TAILLE.get(p) ?? 1) / TAILLE_MAX;
    return { p, valeur, exemple, voisins, proximite, taille };
  });
  const maxAff = Math.max(...bruts.map((b) => b.valeur), 1);

  return bruts
    .map((b) => {
      const s =
        0.45 * (b.valeur / maxAff) + 0.35 * b.proximite + 0.2 * b.taille;
      const raison = b.voisins.length
        ? `Déjà forte chez ses voisins (${b.voisins.slice(0, 2).map(nomPays).join(', ')})`
        : b.exemple
          ? `Profil proche de ${b.exemple.nom}, qui y a déjà pris`
          : 'Grand marché encore inexploité';
      return { b, s, raison };
    })
    .sort((x, y) => y.s - x.s)
    .slice(0, nombre)
    .map(({ b, s, raison }, i) => {
      const probabilite = Math.round(
        Math.min(92, (38 + 58 * s) * (baisse ? 0.55 : 1) - i * 4),
      );
      const facteur = 1 + i * 0.35;
      return {
        pays: b.p,
        probabilite,
        delaiMin: Math.max(2, Math.round(r * 0.7 * facteur)),
        delaiMax: Math.max(4, Math.round(r * 1.6 * facteur) + 1),
        raison,
      };
    });
}
