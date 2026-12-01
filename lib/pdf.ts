/**
 * Petit générateur de PDF, sans dépendance : texte (Helvetica), formes,
 * opacité et images JPEG. Suffisant pour une fiche A4 soignée. Coordonnées
 * en points, origine en HAUT à gauche (converties pour le PDF).
 */

export const A4 = { l: 595.28, h: 841.89 };

type RGB = [number, number, number];

/** « #2f6be0 » → [0.18, 0.42, 0.88] */
export function hex(c: string): RGB {
  const n = parseInt(c.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// Largeurs Helvetica (AFM standard, 1/1000 em), caractères 32 à 126
const LARGEURS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278,
  278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584,
  584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556,
  833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278,
  278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222,
  500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500,
  500, 334, 260, 334, 584,
];

// Caractères typographiques → codes Windows-1252 (encodage WinAnsi du PDF)
const WIN: Record<string, number> = {
  '€': 0x80,
  '‚': 0x82,
  '„': 0x84,
  '…': 0x85,
  '‘': 0x91,
  '’': 0x92,
  '“': 0x93,
  '”': 0x94,
  '•': 0x95,
  '–': 0x96,
  '—': 0x97,
  œ: 0x9c,
  Œ: 0x8c,
};
const REMPLACE: Record<string, string> = {
  '−': '-',
  '≈': '~',
  ' ': ' ',
  ' ': ' ',
  '→': '>',
  '★': '*',
  '✦': '*',
  '↑': '+',
  '↓': '-',
};

/** Texte → octets WinAnsi (les caractères absents perdent leur accent). */
function encoder(t: string): number[] {
  const out: number[] = [];
  for (let c of t) {
    c = REMPLACE[c] ?? c;
    for (const ch of c) {
      const code = ch.charCodeAt(0);
      if (WIN[ch]) out.push(WIN[ch]);
      else if (code < 256 && !(code >= 0x80 && code < 0xa0)) out.push(code);
      else {
        const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
        out.push(base && base.charCodeAt(0) < 128 ? base.charCodeAt(0) : 63);
      }
    }
  }
  return out;
}

function largeurCar(code: number) {
  if (code >= 32 && code <= 126) return LARGEURS[code - 32];
  if (code >= 0xc0) return 560; // lettres accentuées ≈ leur lettre de base
  return 556;
}

export function largeur(t: string, taille: number, gras = false) {
  const w = encoder(t).reduce((s, c) => s + largeurCar(c), 0);
  return (w / 1000) * taille * (gras ? 1.06 : 1);
}

/** Coupe un texte en lignes qui tiennent dans `max` points. */
export function couper(t: string, taille: number, max: number, gras = false) {
  const lignes: string[] = [];
  for (const para of t.split('\n')) {
    let ligne = '';
    for (const mot of para.split(/\s+/)) {
      const essai = ligne ? `${ligne} ${mot}` : mot;
      if (largeur(essai, taille, gras) > max && ligne) {
        lignes.push(ligne);
        ligne = mot;
      } else ligne = essai;
    }
    lignes.push(ligne);
  }
  return lignes;
}

function chaine(octets: number[]) {
  let s = '(';
  for (const o of octets) {
    if (o === 0x28 || o === 0x29 || o === 0x5c)
      s += '\\' + String.fromCharCode(o);
    else if (o < 32 || o > 126) s += '\\' + o.toString(8).padStart(3, '0');
    else s += String.fromCharCode(o);
  }
  return s + ')';
}

/** Dimensions d'un JPEG (marqueurs SOF0 à SOF15). */
function tailleJpeg(d: Uint8Array) {
  let i = 2;
  while (i < d.length) {
    if (d[i] !== 0xff) return null;
    const m = d[i + 1];
    const long = (d[i + 2] << 8) | d[i + 3];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return {
        h: (d[i + 5] << 8) | d[i + 6],
        l: (d[i + 7] << 8) | d[i + 8],
        composantes: d[i + 9],
      };
    }
    i += 2 + long;
  }
  return null;
}

const f = (n: number) => (Math.round(n * 100) / 100).toString();

export class Pdf {
  private pages: string[] = [];
  private op: string[] = [];
  private images: {
    donnees: Uint8Array;
    l: number;
    h: number;
    gris: boolean;
  }[] = [];
  private alphas = new Map<number, string>();

  constructor() {
    this.nouvellePage();
  }

  nouvellePage() {
    if (this.op.length) this.pages.push(this.op.join('\n'));
    this.op = [];
  }

  private y(y: number) {
    return A4.h - y;
  }

  private opacite(a: number) {
    if (a >= 1) return '';
    const cle = Math.round(a * 100);
    if (!this.alphas.has(cle)) this.alphas.set(cle, `GA${cle}`);
    return `/${this.alphas.get(cle)} gs `;
  }

  rect(
    x: number,
    y: number,
    l: number,
    h: number,
    couleur: string,
    alpha = 1,
    rayon = 0,
  ) {
    const [r, g, b] = hex(couleur);
    this.op.push(`q ${this.opacite(alpha)}${f(r)} ${f(g)} ${f(b)} rg`);
    this.chemin(x, y, l, h, rayon);
    this.op.push('f Q');
  }

  /** Contour fin */
  cadre(
    x: number,
    y: number,
    l: number,
    h: number,
    couleur: string,
    epaisseur = 0.8,
    rayon = 0,
    alpha = 1,
  ) {
    const [r, g, b] = hex(couleur);
    this.op.push(
      `q ${this.opacite(alpha)}${f(r)} ${f(g)} ${f(b)} RG ${f(epaisseur)} w`,
    );
    this.chemin(x, y, l, h, rayon);
    this.op.push('S Q');
  }

  private chemin(x: number, y: number, l: number, h: number, rayon: number) {
    const Y = this.y(y + h);
    if (!rayon) {
      this.op.push(`${f(x)} ${f(Y)} ${f(l)} ${f(h)} re`);
      return;
    }
    const r = Math.min(rayon, l / 2, h / 2);
    const k = r * 0.5523;
    const [x1, y1, x2, y2] = [x, Y, x + l, Y + h];
    this.op.push(
      `${f(x1 + r)} ${f(y1)} m ${f(x2 - r)} ${f(y1)} l ${f(x2 - r + k)} ${f(y1)} ${f(x2)} ${f(y1 + r - k)} ${f(x2)} ${f(y1 + r)} c`,
      `${f(x2)} ${f(y2 - r)} l ${f(x2)} ${f(y2 - r + k)} ${f(x2 - r + k)} ${f(y2)} ${f(x2 - r)} ${f(y2)} c`,
      `${f(x1 + r)} ${f(y2)} l ${f(x1 + r - k)} ${f(y2)} ${f(x1)} ${f(y2 - r + k)} ${f(x1)} ${f(y2 - r)} c`,
      `${f(x1)} ${f(y1 + r)} l ${f(x1)} ${f(y1 + r - k)} ${f(x1 + r - k)} ${f(y1)} ${f(x1 + r)} ${f(y1)} c h`,
    );
  }

  cercle(cx: number, cy: number, r: number, couleur: string, alpha = 1) {
    this.rect(cx - r, cy - r, r * 2, r * 2, couleur, alpha, r);
  }

  ligne(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    couleur: string,
    epaisseur = 0.8,
    alpha = 1,
  ) {
    const [r, g, b] = hex(couleur);
    this.op.push(
      `q ${this.opacite(alpha)}${f(r)} ${f(g)} ${f(b)} RG ${f(epaisseur)} w 1 J ${f(x1)} ${f(this.y(y1))} m ${f(x2)} ${f(this.y(y2))} l S Q`,
    );
  }

  polyligne(pts: [number, number][], couleur: string, epaisseur = 1.6) {
    if (pts.length < 2) return;
    const [r, g, b] = hex(couleur);
    const d = pts
      .map(([x, y], i) => `${f(x)} ${f(this.y(y))} ${i ? 'l' : 'm'}`)
      .join(' ');
    this.op.push(
      `q ${f(r)} ${f(g)} ${f(b)} RG ${f(epaisseur)} w 1 J 1 j ${d} S Q`,
    );
  }

  /** Aire sous une courbe, jusqu'à la ligne de base */
  aire(pts: [number, number][], base: number, couleur: string, alpha: number) {
    const [r, g, b] = hex(couleur);
    const d = pts
      .map(([x, y], i) => `${f(x)} ${f(this.y(y))} ${i ? 'l' : 'm'}`)
      .join(' ');
    const [xd] = pts[pts.length - 1];
    const [xp] = pts[0];
    this.op.push(
      `q ${this.opacite(alpha)}${f(r)} ${f(g)} ${f(b)} rg ${d} ${f(xd)} ${f(this.y(base))} l ${f(xp)} ${f(this.y(base))} l h f Q`,
    );
  }

  texte(
    t: string,
    x: number,
    y: number,
    o: {
      taille?: number;
      gras?: boolean;
      couleur?: string;
      alpha?: number;
      align?: 'g' | 'c' | 'd';
    } = {},
  ) {
    const taille = o.taille ?? 10;
    const [r, g, b] = hex(o.couleur ?? '#111827');
    const l = largeur(t, taille, o.gras);
    const X = o.align === 'c' ? x - l / 2 : o.align === 'd' ? x - l : x;
    this.op.push(
      `q ${this.opacite(o.alpha ?? 1)}BT /${o.gras ? 'F2' : 'F1'} ${f(taille)} Tf ${f(r)} ${f(g)} ${f(b)} rg ${f(X)} ${f(this.y(y))} Td ${chaine(encoder(t))} Tj ET Q`,
    );
  }

  /** Paragraphe coupé en lignes ; renvoie la position y après le texte. */
  paragraphe(
    t: string,
    x: number,
    y: number,
    max: number,
    o: {
      taille?: number;
      gras?: boolean;
      couleur?: string;
      interligne?: number;
      lignesMax?: number;
    } = {},
  ) {
    const taille = o.taille ?? 10;
    const pas = taille * (o.interligne ?? 1.4);
    let lignes = couper(t, taille, max, o.gras);
    if (o.lignesMax && lignes.length > o.lignesMax) {
      lignes = lignes.slice(0, o.lignesMax);
      lignes[lignes.length - 1] += '…';
    }
    lignes.forEach((l, i) => this.texte(l, x, y + i * pas, o));
    return y + lignes.length * pas;
  }

  /** Image JPEG, recadrée pour remplir le cadre (comme object-fit: cover). */
  image(
    jpeg: Uint8Array,
    x: number,
    y: number,
    l: number,
    h: number,
    rayon = 0,
  ) {
    const t = tailleJpeg(jpeg);
    if (!t) return;
    this.images.push({
      donnees: jpeg,
      l: t.l,
      h: t.h,
      gris: t.composantes === 1,
    });
    const nom = `Im${this.images.length}`;
    const echelle = Math.max(l / t.l, h / t.h);
    const [il, ih] = [t.l * echelle, t.h * echelle];
    const ix = x + (l - il) / 2;
    const iy = y + (h - ih) / 2;
    this.op.push('q');
    this.chemin(x, y, l, h, rayon);
    this.op.push(
      `W n ${f(il)} 0 0 ${f(ih)} ${f(ix)} ${f(this.y(iy + ih))} cm /${nom} Do Q`,
    );
  }

  /** Assemble le fichier PDF. */
  octets(titre = 'Fiche tendance'): Uint8Array {
    this.nouvellePage();
    const morceaux: (string | Uint8Array)[] = [];
    const decalages: number[] = [];
    let longueur = 0;
    const ecrire = (m: string | Uint8Array) => {
      const o = typeof m === 'string' ? new Uint8Array(encoder(m)) : m;
      morceaux.push(o);
      longueur += o.length;
    };
    const objet = (n: number, corps: string, flux?: Uint8Array) => {
      decalages[n] = longueur;
      ecrire(`${n} 0 obj\n${corps}\n`);
      if (flux) {
        ecrire('stream\n');
        ecrire(flux);
        ecrire('\nendstream\n');
      }
      ecrire('endobj\n');
    };

    ecrire('%PDF-1.4\n%âãÏÓ\n');
    const nPages = this.pages.length;
    // 1 catalogue, 2 pages, 3-4 polices, 5 ressources, 6 infos, puis images et pages
    const premImage = 7;
    const premPage = premImage + this.images.length;
    const kids = Array.from(
      { length: nPages },
      (_, i) => `${premPage + i * 2} 0 R`,
    ).join(' ');
    objet(1, '<< /Type /Catalog /Pages 2 0 R >>');
    objet(2, `<< /Type /Pages /Kids [${kids}] /Count ${nPages} >>`);
    objet(
      3,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    );
    objet(
      4,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    );
    const gs = [...this.alphas]
      .map(([a, nom]) => `/${nom} << /ca ${f(a / 100)} /CA ${f(a / 100)} >>`)
      .join(' ');
    const xo = this.images
      .map((_, i) => `/Im${i + 1} ${premImage + i} 0 R`)
      .join(' ');
    objet(
      5,
      `<< /Font << /F1 3 0 R /F2 4 0 R >> /ExtGState << ${gs} >> /XObject << ${xo} >> >>`,
    );
    objet(
      6,
      `<< /Title ${chaine(encoder(titre))} /Producer (Trend Intelligence - Givaudan) >>`,
    );
    this.images.forEach((im, i) =>
      objet(
        premImage + i,
        `<< /Type /XObject /Subtype /Image /Width ${im.l} /Height ${im.h} /ColorSpace /${im.gris ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.donnees.length} >>`,
        im.donnees,
      ),
    );
    this.pages.forEach((contenu, i) => {
      const n = premPage + i * 2;
      const flux = new Uint8Array(encoder(contenu));
      objet(
        n,
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(A4.l)} ${f(A4.h)}] /Resources 5 0 R /Contents ${n + 1} 0 R >>`,
      );
      objet(n + 1, `<< /Length ${flux.length} >>`, flux);
    });
    const total = premPage + nPages * 2;
    const xref = longueur;
    let table = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let n = 1; n < total; n++)
      table += `${String(decalages[n]).padStart(10, '0')} 00000 n \n`;
    ecrire(table);
    ecrire(
      `trailer\n<< /Size ${total} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
    );
    const sortie = new Uint8Array(longueur);
    let pos = 0;
    for (const m of morceaux) {
      sortie.set(m as Uint8Array, pos);
      pos += (m as Uint8Array).length;
    }
    return sortie;
  }
}
