import { combinaisons } from '@/lib/combinaisons';
import { audience, compact, direction } from '@/lib/indicateurs';
import { prochainsMarches } from '@/lib/marche';
import {
  ETATS,
  etat,
  type Trend,
  variation,
  variation12Mois,
} from '@/lib/modele';
import { nomPays } from '@/lib/pays';

/**
 * Le feed « Ce qui monte » : l'analyse des tendances en hausse et des
 * propositions d'association, en articles courts écrits à partir des
 * données (audience, marchés, combinaisons, avis Data). Déterministes.
 */
export type Rubrique = 'hier' | 'envol' | 'innovation' | 'marches' | 'suivre';

export const RUBRIQUES: Record<Rubrique, string> = {
  hier: 'Depuis hier',
  envol: 'Ça monte',
  innovation: 'À associer',
  marches: 'Prochains marchés',
  suivre: 'À suivre',
};

/** Une tendance « monte » : courbe en hausse et au moins +15 % sur un an. */
export function monte(t: Trend) {
  return direction(t) === 'hausse' && variation12Mois(t) >= 15;
}

export interface Article {
  id: string;
  rubrique: Rubrique;
  trend: Trend;
  partenaire?: Trend;
  titre: string;
  chapo: string;
  paragraphes: string[];
  /** Publié il y a combien de minutes */
  minutes: number;
  /** Temps de lecture, en minutes */
  lecture: number;
  signature: string;
  /** Chiffre clé affiché sur la carte */
  chiffre?: string;
}

function graine(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

const phrases = (t: string) => t.split(/(?<=[.!?])\s+/).filter(Boolean);

export function construireActu(
  trends: Trend[],
  analyses: Record<string, { recommandation: string; explication: string }>,
): Article[] {
  const articles: Article[] = [];
  const paires = new Set<string>();
  for (const t of trends) {
    const a = audience(t);
    const v12 = variation12Mois(t);
    const e = ETATS[etat(t.score)].toLowerCase();
    const ajouter = (
      rubrique: Rubrique,
      art: Omit<
        Article,
        'id' | 'rubrique' | 'trend' | 'minutes' | 'lecture' | 'signature'
      > & {
        signature?: string;
      },
    ) => {
      const mots = [art.chapo, ...art.paragraphes].join(' ').split(' ').length;
      articles.push({
        id: `${t.id}-${rubrique}`,
        rubrique,
        trend: t,
        minutes: Math.round(10 + graine(t.id + rubrique) * 60 * 40),
        lecture: Math.max(1, Math.round(mots / 180)),
        signature: art.signature ?? 'Rédaction Trend Intelligence',
        ...art,
      });
    };

    // Depuis hier : les mouvements de score de la nuit (montées et baisses)
    const v = variation(t);
    if (t.score_veille === null || (v !== null && Math.abs(v) >= 2)) {
      const nouvelle = t.score_veille === null;
      const gagne = (v ?? 0) > 0;
      articles.push({
        id: `${t.id}-hier`,
        rubrique: 'hier',
        trend: t,
        minutes: Math.round(30 + graine(t.id + 'h') * 60 * 20),
        lecture: 1,
        signature: 'Veille Trend Intelligence',
        titre: nouvelle
          ? `Nouvelle tendance : ${t.nom}`
          : `${t.nom} ${gagne ? 'gagne' : 'perd'} ${Math.abs(v!)} points`,
        chapo: nouvelle
          ? `${t.nom} entre dans la veille avec un score de ${t.score}/100.`
          : `Score de durabilité : ${t.score}/100 (${e}), contre ${t.score_veille} hier.`,
        chiffre: nouvelle
          ? 'Nouveau'
          : `${gagne ? '+' : '−'}${Math.abs(v!)} pts`,
        paragraphes: [
          `${t.description}`,
          `Sur un an, l’intérêt est ${v12 >= 0 ? 'en hausse' : 'en baisse'} de ${Math.abs(v12)} %.`,
        ],
      });
    }
    if (!monte(t)) {
      // Les autres tendances de l'API restent dans le feed : « Tout » les montre toutes
      const signe = v12 >= 0 ? '+' : '−';
      ajouter('suivre', {
        titre: `${t.nom} : ${signe}${Math.abs(v12)}\u00a0% d’intérêt en un an`,
        chapo: t.description,
        chiffre: `${signe}${Math.abs(v12)} %`,
        paragraphes: [
          `Score de durabilité : ${t.score}/100, une tendance ${e}. Récurrence ${t.recurrence}/100, diffusion ${t.diffusion}/100.`,
          ...(analyses[t.id]
            ? [
                `L’équipe Data : ${phrases(analyses[t.id].explication)[0] ?? ''}`,
              ]
            : []),
        ],
      });
      continue;
    }
    const combo = combinaisons(t, trends, 1)[0];
    const an = analyses[t.id];
    ajouter('envol', {
      titre: `${t.nom} : +${v12}\u00a0% d’intérêt en un an`,
      chapo: t.description,
      chiffre: `+${v12} %`,
      partenaire: combo?.partenaire,
      paragraphes: [
        `Sur les réseaux, ${compact(a.mentions)} mentions et ${compact(a.vues)} vues le mois dernier, dans ${a.pays} pays. Le mouvement est parti de ${nomPays(t.pays[0])}, puis a gagné ${t.pays.slice(1, 3).map(nomPays).join(' et ') || 'les marchés voisins'}.`,
        `Score de durabilité : ${t.score}/100, une tendance ${e}. Récurrence ${t.recurrence}/100, diffusion ${t.diffusion}/100.`,
        ...(an ? [`L’équipe Data : ${phrases(an.explication)[0] ?? ''}`] : []),
        ...(combo
          ? [
              `À associer : ${combo.concept.toLowerCase()}, avec ${combo.partenaire.nom.toLowerCase()}. ${combo.innovation.charAt(0).toUpperCase()}${combo.innovation.slice(1)}, pour ${combo.moment.toLowerCase()}.`,
            ]
          : []),
      ],
    });
    const prochain = prochainsMarches(t, trends, 1)[0];
    if (prochain && graine(t.id + 'm') > 0.4)
      ajouter('marches', {
        titre: `${t.nom}, prochain arrêt : ${nomPays(prochain.pays)}`,
        chapo: `${prochain.raison}. Arrivée attendue dans ${prochain.delaiMin} à ${prochain.delaiMax} mois.`,
        chiffre: `${prochain.probabilite} %`,
        paragraphes: [
          `${t.nom} est déjà installé en ${t.pays.slice(0, 3).map(nomPays).join(', ')}. Le schéma se répète : le signal naît sur les plateformes, puis l’adoption suit pays par pays.`,
          `Probabilité estimée d’adoption en ${nomPays(prochain.pays)} : ${prochain.probabilite} %. Estimation à partir des pays voisins et des tendances proches.`,
        ],
      });
    const paire = combo ? [t.id, combo.partenaire.id].sort().join('+') : '';
    if (combo && !paires.has(paire) && paires.add(paire))
      ajouter('innovation', {
        titre: `Et si on associait ${t.nom.toLowerCase()} et ${combo.partenaire.nom.toLowerCase()} ?`,
        chapo: `${combo.concept} : ${combo.innovation}.`,
        partenaire: combo.partenaire,
        paragraphes: [
          `L’idée : marier deux tendances qui partagent un public. Moment visé : ${combo.moment.toLowerCase()}.`,
          combo.idee,
          `${combo.avantageMatiere}.`,
        ],
      });
  }
  articles.sort((x, y) => x.minutes - y.minutes);
  // À la une : la plus forte hausse de l'année
  const une = articles
    .filter((x) => x.rubrique === 'envol')
    .sort((x, y) => variation12Mois(y.trend) - variation12Mois(x.trend))[0];
  return une ? [une, ...articles.filter((x) => x !== une)] : articles;
}

/** « 12 min », « 3 h », « 2 j » */
export function ilYa(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h`;
  return `${Math.round(minutes / 60 / 24)} j`;
}
