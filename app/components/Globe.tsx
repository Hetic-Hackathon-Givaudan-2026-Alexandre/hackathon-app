'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type {
  ArcGlobe,
  PointLumineux,
  SceneGlobe,
  ZoneGlobe,
} from '@/app/components/globe/scene';

export type { ArcGlobe, PointLumineux, ZoneGlobe };

export interface MarqueurGlobe {
  id: string;
  lat: number;
  lng: number;
  /** blanc : signal ; rouge : point chaud ; vert : tendance qui monte */
  couleur?: 'blanc' | 'rouge' | 'vert' | 'ambre' | 'prochain';
  taille?: 'petit' | 'moyen' | 'grand';
  /** Bulle affichée au survol */
  titre?: string;
  detail?: string;
  /** Lien ouvert au clic sur le point */
  href?: string;
  /** Photo ronde à la place du point (une tendance) */
  image?: string;
  /** Affiché en retrait (autres tendances pendant un voyage). */
  discret?: boolean;
}

export interface EtiquetteGlobe {
  /** Marqueur auquel l'étiquette est reliée par un trait */
  marqueurId: string;
  titre: string;
  sousTitre: string;
  href?: string;
}

export interface VueGlobe {
  lat: number;
  lng: number;
  /** Distance de la caméra au centre (le rayon de la Terre vaut 1) */
  distance: number;
}

/**
 * Globe 3D photoréaliste (three.js) : textures NASA 4K, nuages, atmosphère,
 * lumières des villes. Glisser pour tourner, pincer / boutons pour zoomer.
 * Les points sont en HTML (nets en HD, cliquables au clavier).
 */
export default function Globe({
  marqueurs = [],
  zones = [],
  points = [],
  arcs = [],
  onPoint,
  intro = false,
  etiquette,
  vue,
  decalage = { x: 0, y: 0 },
  rotationAuto = true,
  zoomMolette = false,
  commandes = true,
  interactif = true,
  afficherIndice = true,
  onMarqueur,
  className = '',
}: {
  marqueurs?: MarqueurGlobe[];
  zones?: ZoneGlobe[];
  /** Centaines de petits points lumineux (villes), rendus par la carte graphique */
  points?: PointLumineux[];
  /** Arcs lumineux animés entre pays */
  arcs?: ArcGlobe[];
  /** Clic sur un point lumineux (index dans `points`) */
  onPoint?: (index: number) => void;
  /** Arrivée animée depuis l'espace */
  intro?: boolean;
  etiquette?: EtiquetteGlobe;
  vue: VueGlobe;
  /** Décale le globe dans son cadre (fractions de la largeur / hauteur) */
  decalage?: { x: number; y: number };
  rotationAuto?: boolean;
  /** Zoom à la molette (à éviter quand la page doit défiler) */
  zoomMolette?: boolean;
  /** Boutons zoom + / − et recentrer */
  commandes?: boolean;
  /** Le globe répond au glisser (sinon la page défile par-dessus) */
  interactif?: boolean;
  /** Bulle « Glissez pour faire tourner la Terre » au démarrage */
  afficherIndice?: boolean;
  /** Clic sur un point sans lien (ex. ouvrir le voyage dans le temps) */
  onMarqueur?: (id: string) => void;
  className?: string;
}) {
  const cadre = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<SceneGlobe | null>(null);
  const elements = useRef(new Map<string, HTMLElement>());
  const elEtiquette = useRef<HTMLDivElement>(null);
  const premiereVue = useRef(true);
  const [pret, setPret] = useState(false);
  const [indice, setIndice] = useState(true);
  const [erreur, setErreur] = useState(false);

  // Données lues à chaque image par la boucle de rendu
  const donnees = useRef({ marqueurs, etiquette, vue });
  donnees.current = { marqueurs, etiquette, vue };

  // Création de la scène (une seule fois)
  useEffect(() => {
    let annule = false;
    let instance: SceneGlobe | null = null;
    const reduit = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    import('@/app/components/globe/scene')
      .then(({ SceneGlobe }) => {
        if (annule || !cadre.current || !canvas.current) return;
        instance = new SceneGlobe(cadre.current, canvas.current, {
          dossierTextures: '/textures',
          rotationAuto: rotationAuto && !reduit,
          onPret: () => setPret(true),
          intro: intro && !reduit,
        });
        scene.current = instance;
        const { vue: v } = donnees.current;
        instance.placer(v.lat, v.lng, v.distance);
        instance.setDecalage(decalage.x, decalage.y, false);
        instance.setZones(zones);
        instance.setPoints(points);
        instance.setArcs(arcs);
        instance.setZoomMolette(zoomMolette);
        instance.setInteractif(interactif);
        const s = instance;
        s.onImage = () => placerElements(s);
      })
      .catch(() => setErreur(true));

    return () => {
      annule = true;
      instance?.detruire();
      scene.current = null;
    };
    // La scène est créée une seule fois ; les props sont suivies par les effets ci-dessous
  }, []);

  useEffect(() => {
    scene.current?.setZones(zones);
  }, [zones]);

  useEffect(() => {
    scene.current?.setPoints(points);
  }, [points]);

  useEffect(() => {
    scene.current?.setArcs(arcs);
  }, [arcs]);

  // Un clic (sans glisser) sur un point lumineux
  const appui = useRef<{ x: number; y: number } | null>(null);
  const rappelPoint = useRef(onPoint);
  rappelPoint.current = onPoint;

  useEffect(() => {
    scene.current?.setDecalage(decalage.x, decalage.y);
  }, [decalage.x, decalage.y]);

  useEffect(() => {
    scene.current?.setZoomMolette(zoomMolette);
  }, [zoomMolette]);

  useEffect(() => {
    scene.current?.setInteractif(interactif);
  }, [interactif]);

  useEffect(() => {
    const reduit = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    scene.current?.setRotationAuto(rotationAuto && !reduit);
  }, [rotationAuto]);

  // Changement de vue : vol animé jusqu'au nouveau point
  useEffect(() => {
    if (premiereVue.current) {
      premiereVue.current = false;
      return;
    }
    scene.current?.volerVers(vue.lat, vue.lng, vue.distance);
  }, [vue.lat, vue.lng, vue.distance]);

  // L'indice « Glissez pour explorer » disparaît après quelques secondes
  useEffect(() => {
    if (!pret) return;
    const t = setTimeout(() => setIndice(false), 5000);
    return () => clearTimeout(t);
  }, [pret]);

  /** Place les points et l'étiquette HTML sur le globe (à chaque image). */
  function placerElements(s: SceneGlobe) {
    for (const m of donnees.current.marqueurs) {
      const el = elements.current.get(m.id);
      if (!el) continue;
      const p = s.projeter(m.lat, m.lng);
      el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      el.style.opacity = String(p.visible);
      el.style.visibility = p.visible < 0.02 ? 'hidden' : 'visible';
    }
    const e = donnees.current.etiquette;
    const el = elEtiquette.current;
    if (e && el) {
      const m = donnees.current.marqueurs.find((x) => x.id === e.marqueurId);
      if (m) {
        const p = s.projeter(m.lat, m.lng);
        el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
        el.style.opacity = String(p.visible);
        el.style.visibility = p.visible < 0.02 ? 'hidden' : 'visible';
      }
    }
  }

  const contenuEtiquette = etiquette && (
    <>
      <span className="etiquette-trait" aria-hidden="true" />
      <span className="etiquette-bulle verre-fonce">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-lueur/90 text-espace">
          <IconeFeuille />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-[15px] font-medium text-texte">
            {etiquette.titre}
          </span>
          <span className="text-[13px] text-brume">{etiquette.sousTitre}</span>
        </span>
        <span aria-hidden="true" className="ml-2 text-brume">
          ›
        </span>
      </span>
    </>
  );

  return (
    <div
      ref={cadre}
      role="group"
      aria-label="Globe interactif : glissez pour le faire tourner"
      className={`globe relative h-full w-full overflow-hidden ${className}`}
    >
      {/* Lueur d'attente pendant le chargement des textures */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-1000 ${pret ? 'opacity-0' : 'opacity-100'}`}
        style={{
          background: `radial-gradient(circle at ${50 + decalage.x * 100}% ${50 + decalage.y * 100}%, rgb(40 100 200 / 0.22), transparent 45%)`,
        }}
      />
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          appui.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const a = appui.current;
          appui.current = null;
          if (!a || !rappelPoint.current || !scene.current) return;
          if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > 6) return;
          const r = e.currentTarget.getBoundingClientRect();
          const i = scene.current.pointSous(
            e.clientX - r.left,
            e.clientY - r.top,
          );
          if (i >= 0) rappelPoint.current(i);
        }}
        className={`globe-canvas absolute inset-0 block h-full w-full ${interactif ? 'cursor-grab touch-none active:cursor-grabbing' : 'touch-pan-y'} ${pret ? 'globe-pret' : ''}`}
      />

      {/* Points */}
      <div className="pointer-events-none absolute inset-0">
        {marqueurs.map((m) => {
          const contenu = (
            <>
              {m.image ? (
                <img
                  src={m.image}
                  alt=""
                  decoding="async"
                  draggable={false}
                  className="marqueur-photo"
                />
              ) : (
                <>
                  <span className="marqueur-halo" />
                  <span className="marqueur-onde" />
                  <span className="marqueur-coeur" />
                </>
              )}
              {m.titre && (
                <span className="marqueur-bulle verre-fonce">
                  <span className="font-medium text-texte">{m.titre}</span>
                  {m.detail && (
                    <span className="block text-[13px] text-brume">
                      {m.detail}
                    </span>
                  )}
                </span>
              )}
            </>
          );
          const classes = `marqueur marqueur-${m.couleur ?? 'blanc'} marqueur-${m.taille ?? 'moyen'}${m.image ? ' marqueur-avec-photo' : ''}${m.discret ? ' marqueur-discret' : ''}`;
          const ref = (el: HTMLElement | null) => {
            if (el) elements.current.set(m.id, el);
            else elements.current.delete(m.id);
          };
          return m.href ? (
            <Link
              key={m.id}
              ref={ref}
              href={m.href}
              className={classes}
              aria-label={[m.titre, m.detail].filter(Boolean).join(', ')}
            >
              {contenu}
            </Link>
          ) : onMarqueur ? (
            <button
              key={m.id}
              ref={ref}
              type="button"
              className={`${classes} cursor-pointer`}
              aria-label={[m.titre, m.detail].filter(Boolean).join(', ')}
              onClick={() => onMarqueur(m.id)}
            >
              {contenu}
            </button>
          ) : (
            <span
              key={m.id}
              ref={ref}
              className={classes}
              tabIndex={m.titre ? 0 : undefined}
              aria-label={m.titre}
            >
              {contenu}
            </span>
          );
        })}

        {etiquette && (
          <div ref={elEtiquette} className="etiquette-globe">
            {etiquette.href ? (
              <Link href={etiquette.href} className="pointer-events-auto">
                {contenuEtiquette}
              </Link>
            ) : (
              contenuEtiquette
            )}
          </div>
        )}
      </div>

      {commandes && pret && (
        <div className="absolute right-5 bottom-5 z-10 flex flex-col overflow-hidden rounded-full verre-fonce">
          <BoutonCommande
            libelle="Zoomer"
            onClick={() => scene.current?.zoomer(0.8)}
          >
            +
          </BoutonCommande>
          <BoutonCommande
            libelle="Dézoomer"
            onClick={() => scene.current?.zoomer(1.25)}
          >
            −
          </BoutonCommande>
          <BoutonCommande
            libelle="Recentrer"
            onClick={() =>
              scene.current?.volerVers(vue.lat, vue.lng, vue.distance)
            }
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
            </svg>
          </BoutonCommande>
        </div>
      )}

      {pret && afficherIndice && (
        <p
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 rounded-full px-4 whitespace-nowrap lg:block py-2 text-[13px] tracking-wide text-brume transition-opacity duration-700 verre-fonce ${indice ? 'opacity-100' : 'opacity-0'}`}
          style={{ marginLeft: `${decalage.x * 100}%` }}
        >
          Glissez pour faire tourner la Terre · pincez pour zoomer
        </p>
      )}

      {erreur && (
        // Sans WebGL : la vraie texture de la Terre sur une sphère en CSS,
        // qui tourne doucement, pour garder continents et nuages visibles
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div
            className="globe-secours relative aspect-square w-[min(46%,60vh)] overflow-hidden rounded-full"
            style={{
              marginLeft: `${decalage.x * 100}%`,
              backgroundImage: `url(${TEXTURE_SECOURS})`,
            }}
          >
            <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_32%_30%,transparent_35%,rgb(0_0_0/0.55)_75%,rgb(0_0_0/0.85)_100%)]" />
          </div>
        </div>
      )}
    </div>
  );
}

/** Texture affichée si la 3D est indisponible. */
const TEXTURE_SECOURS = '/textures/terre-jour.jpg';

function BoutonCommande({
  libelle,
  onClick,
  children,
}: {
  libelle: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={libelle}
      title={libelle}
      onClick={onClick}
      className="grid h-10 w-10 place-items-center text-lg text-texte/80 transition-colors hover:bg-white/10 hover:text-texte"
    >
      {children}
    </button>
  );
}

function IconeFeuille() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[18px] w-[18px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Z" />
      <path d="M5 19 13 11" />
    </svg>
  );
}
