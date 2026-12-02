'use client';

import { useEffect, useId, useRef, useState } from 'react';

export interface PointCourbe {
  libelle: string;
  valeur: number;
}

/**
 * Courbe lumineuse (SVG), style « néon bleu » : trait fin lissé qui s'allume
 * de gauche à droite, halo diffus, grille qui s'efface vers le haut, point
 * brillant au sommet, lueur en bas du cadre. Bulle au survol ; un clic
 * choisit un point (vue Historique).
 */
export default function CourbeLumineuse({
  points,
  hauteur = 150,
  min,
  max,
  graduations,
  formatY = (v) => String(v),
  formatBulle = (p) => `${p.libelle} : ${p.valeur}`,
  etiquettesX = 6,
  selection,
  onSelection,
  libelle,
  couleur = '#7fb6ff',
}: {
  points: PointCourbe[];
  /** Couleur du tracé (bleu par défaut, corail pour une tendance en baisse) */
  couleur?: string;
  hauteur?: number;
  min?: number;
  max?: number;
  /** Valeurs de l'axe vertical à afficher (sinon : pas d'axe) */
  graduations?: number[];
  formatY?: (v: number) => string;
  formatBulle?: (p: PointCourbe) => string;
  /** Nombre d'étiquettes sous l'axe horizontal */
  etiquettesX?: number;
  /** Point mis en avant (index) */
  selection?: number;
  onSelection?: (i: number) => void;
  libelle: string;
}) {
  const id = useId().replace(/:/g, '');
  const cadre = useRef<HTMLDivElement>(null);
  const [largeur, setLargeur] = useState(600);
  const [survol, setSurvol] = useState<number | null>(null);

  useEffect(() => {
    const el = cadre.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) =>
      setLargeur(Math.max(120, e.contentRect.width)),
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const gauche = graduations ? 52 : 8;
  const droite = 12;
  const haut = 14;
  const bas = 28;
  const l = largeur - gauche - droite;
  const h = hauteur - haut - bas;
  const valeurs = points.map((p) => p.valeur);
  const vMin = min ?? Math.min(...valeurs);
  const vMax = max ?? Math.max(...valeurs);
  const etendue = Math.max(1e-6, vMax - vMin);
  const X = (i: number) =>
    gauche + (points.length === 1 ? l / 2 : (i / (points.length - 1)) * l);
  const Y = (v: number) => haut + h - ((v - vMin) / etendue) * h;
  const xy = points.map((p, i) => [X(i), Y(p.valeur)] as const);
  const trace = cheminMonotone(xy);

  const pasX = Math.max(
    1,
    Math.round((points.length - 1) / Math.max(1, etiquettesX - 1)),
  );
  const indicesX = points
    .map((_, i) => i)
    .filter((i) => i % pasX === 0 || (pasX === 1 && i === points.length - 1));

  const actif = survol ?? selection ?? null;
  const dernier = points.length - 1;
  // Le sommet de la courbe porte le point lumineux
  const sommet = valeurs.indexOf(Math.max(...valeurs));
  const CASE = 26;

  function indiceDepuis(clientX: number) {
    const rect = cadre.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = clientX - rect.left - gauche;
    return Math.max(0, Math.min(dernier, Math.round((x / l) * dernier)));
  }

  return (
    <div
      ref={cadre}
      className="relative w-full select-none"
      style={{ height: hauteur }}
    >
      {/* Lueur venue du bas, comme une source de lumière sous la carte */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-2 h-2/3"
        style={{
          background: `radial-gradient(ellipse 70% 100% at 50% 100%, color-mix(in srgb, ${couleur} 22%, transparent), transparent 70%)`,
        }}
      />
      <svg
        width={largeur}
        height={hauteur}
        role="img"
        aria-label={libelle}
        className={`relative ${onSelection ? 'cursor-pointer' : ''}`}
        onPointerMove={(e) => setSurvol(indiceDepuis(e.clientX))}
        onPointerLeave={() => setSurvol(null)}
        onClick={(e) => {
          const i = indiceDepuis(e.clientX);
          if (i !== null) onSelection?.(i);
        }}
      >
        <defs>
          {/* Trait : discret à gauche, de plus en plus lumineux vers la droite */}
          <linearGradient
            id={`trait-${id}`}
            gradientUnits="userSpaceOnUse"
            x1={gauche}
            x2={gauche + l}
            y1="0"
            y2="0"
          >
            <stop offset="0%" stopColor={couleur} stopOpacity="0.25" />
            <stop offset="35%" stopColor={couleur} stopOpacity="0.85" />
            <stop offset="100%" stopColor={couleur} stopOpacity="1" />
          </linearGradient>
          <filter
            id={`halo-${id}`}
            x="-10%"
            y="-60%"
            width="120%"
            height="220%"
          >
            <feGaussianBlur stdDeviation="6" />
          </filter>
          <radialGradient id={`point-${id}`}>
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="35%" stopColor={couleur} stopOpacity="0.55" />
            <stop offset="100%" stopColor={couleur} stopOpacity="0" />
          </radialGradient>
          {/* Grille : visible en bas, effacée vers le haut */}
          <pattern
            id={`grille-${id}`}
            width={CASE}
            height={CASE}
            patternUnits="userSpaceOnUse"
            x={gauche}
            y={haut + h}
          >
            <path
              d={`M${CASE} 0V${CASE}M0 ${CASE}H${CASE}`}
              fill="none"
              stroke={couleur}
              strokeOpacity="0.16"
              strokeWidth="1"
            />
          </pattern>
          <linearGradient id={`fondu-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
            <stop offset="100%" stopColor="#fff" stopOpacity="1" />
          </linearGradient>
          <mask id={`masque-${id}`}>
            <rect
              x={gauche}
              y={haut}
              width={l}
              height={h}
              fill={`url(#fondu-${id})`}
            />
          </mask>
        </defs>

        <rect
          x={gauche}
          y={haut}
          width={l}
          height={h}
          fill={`url(#grille-${id})`}
          mask={`url(#masque-${id})`}
        />

        {graduations?.map((g) => (
          <text
            key={g}
            x={gauche - 10}
            y={Y(g) + 4}
            textAnchor="end"
            className="fill-brume text-[13px] tabular-nums"
          >
            {formatY(g)}
          </text>
        ))}

        {/* Halo diffus sous le trait, puis le trait net */}
        <path
          d={trace}
          fill="none"
          stroke={couleur}
          strokeOpacity="0.55"
          strokeWidth="7"
          strokeLinecap="round"
          filter={`url(#halo-${id})`}
        />
        <path
          d={trace}
          fill="none"
          stroke={`url(#trait-${id})`}
          strokeWidth="2.4"
          strokeLinecap="round"
          className="courbe-trace"
          pathLength={1}
        />

        {/* Point lumineux au sommet */}
        <g
          pointerEvents="none"
          className="courbe-sommet transition-opacity duration-200"
          opacity={actif === null ? 1 : 0}
        >
          <circle
            cx={X(sommet)}
            cy={Y(points[sommet].valeur)}
            r="18"
            fill={`url(#point-${id})`}
          />
          <circle
            cx={X(sommet)}
            cy={Y(points[sommet].valeur)}
            r="6"
            fill="#e6f0ff"
          />
        </g>

        {indicesX.map((i) => (
          <text
            key={i}
            x={X(i)}
            y={hauteur - 6}
            textAnchor={i === 0 ? 'start' : i === dernier ? 'end' : 'middle'}
            className="fill-brume text-[13.5px]"
          >
            {points[i].libelle}
          </text>
        ))}

        {actif !== null && (
          <g pointerEvents="none">
            <line
              x1={X(actif)}
              x2={X(actif)}
              y1={Y(points[actif].valeur)}
              y2={haut + h}
              stroke={couleur}
              strokeOpacity="0.35"
            />
            <circle
              cx={X(actif)}
              cy={Y(points[actif].valeur)}
              r="18"
              fill={`url(#point-${id})`}
            />
            <circle
              cx={X(actif)}
              cy={Y(points[actif].valeur)}
              r="6"
              fill="#e6f0ff"
            />
          </g>
        )}
      </svg>

      {actif !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-xl px-3 py-1.5 text-center text-[13px] whitespace-nowrap verre-fonce"
          style={{
            left: Math.min(Math.max(X(actif), 60), largeur - 60),
            top: Y(points[actif].valeur) - 14,
          }}
        >
          {formatBulle(points[actif])
            .split('\n')
            .map((ligne, i) => (
              <span
                key={i}
                className={i === 0 ? 'block text-texte' : 'block'}
                style={i === 0 ? undefined : { color: couleur }}
              >
                {ligne}
              </span>
            ))}
        </div>
      )}
    </div>
  );
}

/** Tracé lissé monotone (Fritsch-Carlson) : la courbe ne dépasse jamais les points. */
function cheminMonotone(p: readonly (readonly [number, number])[]) {
  const n = p.length;
  if (n === 0) return '';
  if (n === 1) return `M${p[0][0]},${p[0][1]}`;
  const dx = p.slice(1).map((q, i) => q[0] - p[i][0]);
  const pente = p.slice(1).map((q, i) => (q[1] - p[i][1]) / dx[i]);
  const t: number[] = [pente[0]];
  for (let i = 1; i < n - 1; i++) {
    t.push(pente[i - 1] * pente[i] <= 0 ? 0 : (pente[i - 1] + pente[i]) / 2);
  }
  t.push(pente[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (pente[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i] / pente[i];
    const b = t[i + 1] / pente[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      t[i] = k * a * pente[i];
      t[i + 1] = k * b * pente[i];
    }
  }
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${p[i][0] + h},${p[i][1] + t[i] * h} ${p[i + 1][0] - h},${p[i + 1][1] - t[i + 1] * h} ${p[i + 1][0]},${p[i + 1][1]}`;
  }
  return d;
}
