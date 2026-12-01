import type { Conseil } from '@/lib/avis';
import type { Proposition } from '@/lib/catalogue';
import type { Combinaison } from '@/lib/combinaisons';
import {
  audience,
  CYCLE,
  compact,
  etapeCycle,
  moisLong,
} from '@/lib/indicateurs';
import { type Lecture, OPPORTUNITES } from '@/lib/lecture';
import type { ProchainMarche } from '@/lib/marche';
import {
  ETATS,
  etat,
  METIERS,
  type Trend,
  variation12Mois,
} from '@/lib/modele';
import { nomPays } from '@/lib/pays';
import { A4, Pdf } from '@/lib/pdf';
import type { Ressource } from '@/lib/ressources';

/** Palette de la fiche imprimée (fond clair, accents bleu Givaudan) */
const NUIT = '#0a1430';
const BLEU = '#2f6be0';
const BLEU_CLAIR = '#e8f0ff';
const GRIS = '#5b6475';
const FILET = '#dde3ee';
const CORAIL = '#d9534f';

export interface DonneesFiche {
  trend: Trend;
  proposition: Proposition;
  lecture: Lecture;
  action: string;
  combo?: Combinaison;
  prochain?: ProchainMarche;
  ressource: Ressource | null;
  monAvis?: { conseil: Conseil; note: string } | null;
  photo?: Uint8Array | null;
}

const AVIS: Record<Conseil, string> = {
  investir: 'Je conseillerais d’investir',
  attendre: 'J’attendrais encore',
  non: 'Je ne conseillerais pas',
};

/** « Déc. 24 » pour le mois i de la courbe (0 = décembre 2021) */
function moisCourt(i: number) {
  const d = new Date(2021, 11 + i, 1);
  const m = d.toLocaleDateString('fr-FR', { month: 'short' });
  return `${m.charAt(0).toUpperCase()}${m.slice(1)} ${String(d.getFullYear()).slice(2)}`;
}

/** Fiche tendance A4, une page, prête à envoyer à un client ou à l'équipe. */
export function ficheTendancePdf(d: DonneesFiche): Uint8Array {
  const { trend: t, lecture: l } = d;
  const pdf = new Pdf();
  const M = 40; // marges
  const L = A4.l - 2 * M;

  // --- Bandeau : photo pleine largeur, voile nuit, titre ---
  const hBand = 172;
  pdf.rect(0, 0, A4.l, hBand, NUIT);
  if (d.photo) {
    pdf.image(d.photo, 0, 0, A4.l, hBand);
    pdf.rect(0, 0, A4.l, hBand, NUIT, 0.55);
    pdf.rect(0, hBand - 90, A4.l, 90, NUIT, 0.5);
  }
  pdf.texte('Givaudan', M, 34, { taille: 15, gras: true, couleur: '#ffffff' });
  pdf.texte('Trend Intelligence', M + 78, 34, {
    taille: 11,
    couleur: '#ffffff',
    alpha: 0.8,
  });
  pdf.texte(
    new Date().toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    A4.l - M,
    34,
    { taille: 9, couleur: '#ffffff', alpha: 0.85, align: 'd' },
  );
  pdf.texte('FICHE TENDANCE', M, hBand - 78, {
    taille: 8.5,
    gras: true,
    couleur: '#9cc0ff',
  });
  pdf.texte(t.nom, M, hBand - 46, {
    taille: 32,
    gras: true,
    couleur: '#ffffff',
  });
  const sousTitre = `${METIERS[t.metier]}  ·  ${t.categories.join(', ')}  ·  Origine : ${nomPays(t.pays[0])}`;
  pdf.texte(sousTitre, M, hBand - 22, {
    taille: 10,
    couleur: '#ffffff',
    alpha: 0.85,
  });

  // --- Notre lecture (encart bleu) + score ---
  let y = hBand + 22;
  const hLecture = 86;
  pdf.rect(M, y, L - 132, hLecture, BLEU, 1, 10);
  pdf.texte('NOTRE LECTURE', M + 18, y + 22, {
    taille: 8.5,
    gras: true,
    couleur: '#cfe0ff',
  });
  pdf.texte(OPPORTUNITES[l.opportunite].titre, M + 18, y + 47, {
    taille: 20,
    gras: true,
    couleur: '#ffffff',
  });
  pdf.paragraphe(
    `${l.raison}${l.parData ? ' Avis de l’équipe Data inclus.' : ''}`,
    M + 18,
    y + 66,
    L - 168,
    {
      taille: 9.5,
      couleur: '#ffffff',
      lignesMax: 2,
    },
  );
  // Score
  const xs = A4.l - M - 120;
  pdf.rect(xs, y, 120, hLecture, BLEU_CLAIR, 1, 10);
  pdf.texte('SCORE DE DURABILITÉ', xs + 60, y + 22, {
    taille: 7.5,
    gras: true,
    couleur: BLEU,
    align: 'c',
  });
  pdf.texte(String(t.score), xs + 60, y + 60, {
    taille: 34,
    gras: true,
    couleur: NUIT,
    align: 'c',
  });
  pdf.texte(`/100 · ${ETATS[etat(t.score)]}`, xs + 60, y + 78, {
    taille: 9,
    couleur: GRIS,
    align: 'c',
  });

  // --- Où en est la tendance (frise du cycle de vie) ---
  y += hLecture + 30;
  pdf.texte('OÙ EN EST LA TENDANCE', M, y, {
    taille: 8.5,
    gras: true,
    couleur: BLEU,
  });
  const yF = y + 26;
  pdf.ligne(M + 6, yF, M + L - 6, yF, FILET, 6);
  pdf.ligne(
    M + 6 + l.fenetre[0] * (L - 12),
    yF,
    M + 6 + l.fenetre[1] * (L - 12),
    yF,
    '#9cc0ff',
    6,
  );
  const xp = M + 6 + l.position * (L - 12);
  pdf.cercle(xp, yF, 8, BLEU);
  pdf.cercle(xp, yF, 3.5, '#ffffff');
  pdf.texte('Aujourd’hui', xp, yF - 14, {
    taille: 8.5,
    gras: true,
    couleur: NUIT,
    align: 'c',
  });
  CYCLE.forEach((c, i) => {
    pdf.texte(c, M + (L / 4) * (i + 0.5), yF + 22, {
      taille: 9,
      gras: i === etapeCycle(t),
      couleur: i === etapeCycle(t) ? NUIT : GRIS,
      align: 'c',
    });
  });
  pdf.texte(
    'Zone bleu clair : la fenêtre pour créer et lancer',
    M + L / 2,
    yF + 38,
    {
      taille: 8,
      couleur: GRIS,
      align: 'c',
    },
  );

  // --- Chiffres clés ---
  y = yF + 56;
  const a = audience(t);
  const v12 = variation12Mois(t);
  const chiffres: [string, string, string][] = [
    [
      'Intérêt 12 mois',
      `${v12 >= 0 ? '+' : '-'}${Math.abs(v12)} %`,
      v12 >= 0 ? BLEU : CORAIL,
    ],
    ['Mentions', compact(a.mentions), NUIT],
    ['Vues', compact(a.vues), NUIT],
    ['Pays actifs', String(a.pays), NUIT],
  ];
  const lc = (L - 3 * 10) / 4;
  chiffres.forEach(([lib, val, coul], i) => {
    const x = M + i * (lc + 10);
    pdf.cadre(x, y, lc, 52, FILET, 0.8, 8);
    pdf.texte(lib, x + 12, y + 17, { taille: 8.5, couleur: GRIS });
    pdf.texte(val, x + 12, y + 40, { taille: 18, gras: true, couleur: coul });
  });

  // --- Courbe d'intérêt sur 24 mois ---
  y += 52 + 28;
  pdf.texte('ÉVOLUTION DE L’INTÉRÊT (24 MOIS, INDICE 0-100)', M, y, {
    taille: 8.5,
    gras: true,
    couleur: BLEU,
  });
  const yC = y + 12;
  const hC = 80;
  const serie = t.courbe.slice(-24);
  const debut = t.courbe.length - serie.length;
  for (let g = 0; g <= 4; g++) {
    pdf.ligne(M, yC + (hC * g) / 4, M + L, yC + (hC * g) / 4, FILET, 0.5);
  }
  const pts: [number, number][] = serie.map((v, i) => [
    M + (i / (serie.length - 1)) * L,
    yC + hC - (v / 100) * hC,
  ]);
  pdf.aire(pts, yC + hC, BLEU, 0.12);
  pdf.polyligne(pts, BLEU, 2);
  const [xd, yd] = pts[pts.length - 1];
  pdf.cercle(xd, yd, 4, BLEU);
  [0, 6, 12, 18, 23].forEach((i) =>
    pdf.texte(
      moisCourt(debut + i),
      M + (i / (serie.length - 1)) * L,
      yC + hC + 14,
      {
        taille: 7.5,
        couleur: GRIS,
        align: i === 0 ? 'g' : i === 23 ? 'd' : 'c',
      },
    ),
  );

  // --- Deux colonnes : que faire / matière ---
  y = yC + hC + 32;
  const lCol = (L - 16) / 2;
  const hCol = 160;
  // Colonne gauche : à notre place
  pdf.rect(M, y, lCol, hCol, BLEU_CLAIR, 1, 10);
  pdf.texte('À NOTRE PLACE, NOUS…', M + 16, y + 22, {
    taille: 8.5,
    gras: true,
    couleur: BLEU,
  });
  let yy = pdf.paragraphe(d.action, M + 16, y + 42, lCol - 32, {
    taille: 10,
    couleur: NUIT,
    interligne: 1.4,
    lignesMax: 5,
  });
  const solution = d.proposition.auCatalogue
    ? `Au catalogue : ${d.proposition.auCatalogue.nom} (≈ 1 mois)`
    : d.proposition.aDevelopper
      ? `À développer : ${d.proposition.aDevelopper.nom} (≈ ${d.proposition.delaiMois} mois)`
      : d.combo
        ? `Association : ${d.combo.concept}`
        : 'Création dédiée à imaginer';
  yy = pdf.paragraphe(solution, M + 16, yy + 8, lCol - 32, {
    taille: 9,
    gras: true,
    couleur: NUIT,
    lignesMax: 2,
  });
  if (d.prochain)
    pdf.paragraphe(
      `Prochain marché : ${nomPays(d.prochain.pays)}, dans ${d.prochain.delaiMin} à ${d.prochain.delaiMax} mois (${d.prochain.probabilite} %)`,
      M + 16,
      yy + 4,
      lCol - 32,
      { taille: 9, couleur: GRIS, lignesMax: 2 },
    );

  // Colonne droite : association + matière
  const xr = M + lCol + 16;
  pdf.cadre(xr, y, lCol, hCol, FILET, 0.8, 10);
  pdf.texte('ASSOCIATION PROPOSÉE', xr + 16, y + 22, {
    taille: 8.5,
    gras: true,
    couleur: BLEU,
  });
  let yr = y + 40;
  if (d.combo) {
    yr = pdf.paragraphe(
      `${t.nom} × ${d.combo.partenaire.nom}`,
      xr + 16,
      yr,
      lCol - 32,
      { taille: 11, gras: true, couleur: NUIT, lignesMax: 2 },
    );
    yr = pdf.paragraphe(
      `${d.combo.innovation.charAt(0).toUpperCase()}${d.combo.innovation.slice(1)}, pour ${d.combo.moment.toLowerCase()}.`,
      xr + 16,
      yr + 2,
      lCol - 32,
      { taille: 9, couleur: GRIS, lignesMax: 2 },
    );
  } else {
    yr = pdf.paragraphe(
      'Aucune association assez compatible pour l’instant.',
      xr + 16,
      yr,
      lCol - 32,
      { taille: 9, couleur: GRIS },
    );
  }
  pdf.texte('MATIÈRE PREMIÈRE', xr + 16, yr + 12, {
    taille: 8.5,
    gras: true,
    couleur: BLEU,
  });
  yr += 27;
  if (d.ressource) {
    yr = pdf.paragraphe(d.ressource.matiere, xr + 16, yr, lCol - 32, {
      taille: 9.5,
      gras: true,
      couleur: NUIT,
      lignesMax: 1,
    });
    d.ressource.producteurs.slice(0, 3).forEach((p) => {
      pdf.texte(nomPays(p.pays), xr + 16, yr + 2, { taille: 9, couleur: NUIT });
      pdf.rect(xr + 110, yr - 5, ((lCol - 160) * p.part) / 100, 6, BLEU, 1, 3);
      pdf.texte(`${p.part} %`, xr + lCol - 16, yr + 2, {
        taille: 9,
        couleur: GRIS,
        align: 'd',
      });
      yr += 13;
    });
  }

  // --- Mon avis ---
  y += hCol + 20;
  pdf.texte('MON AVIS', M, y, { taille: 8.5, gras: true, couleur: BLEU });
  pdf.paragraphe(
    d.monAvis
      ? `${AVIS[d.monAvis.conseil]}${d.monAvis.note ? ` : « ${d.monAvis.note} »` : '.'}`
      : 'Pas encore donné.',
    M + 70,
    y,
    L - 70,
    { taille: 10, couleur: NUIT, lignesMax: 2 },
  );

  // --- Pied de page ---
  pdf.ligne(M, A4.h - 46, A4.l - M, A4.h - 46, FILET, 0.6);
  pdf.texte(
    `Prototype G16 (HETIC × Givaudan) · ${t.simule ? 'Données simulées' : 'Données réelles de l’équipe Data'} · catalogue d’arômes simulé · ${moisLong(t.courbe.length - 1)}`,
    M,
    A4.h - 30,
    { taille: 7.5, couleur: GRIS },
  );
  pdf.texte('Givaudan · Human by nature', A4.l - M, A4.h - 30, {
    taille: 7.5,
    gras: true,
    couleur: BLEU,
    align: 'd',
  });

  return pdf.octets(`Fiche tendance : ${t.nom}`);
}
