/**
 * Moteur du globe photoréaliste (three.js, WebGL), sans React.
 *
 * - Terre : textures NASA (jour, lumières des villes, relief, océans), 4K
 *   affichées d'abord puis 8K chargées en tâche de fond.
 * - Nuages, atmosphère (halo bleu), soleil fixe par rapport à la caméra.
 * - Zones vertes : régions où une tendance monte.
 * - Points de villes (centaines de points lumineux rendus par la carte
 *   graphique) et arcs lumineux animés entre pays.
 * - Lueur (bloom) sur tout ce qui brille, intro animée, ciel étoilé.
 *
 * Latence : les images sont décodées hors du fil principal et gardées en
 * cache entre les pages ; la résolution s'adapte si l'ordinateur peine.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  Points,
  QuadraticBezierCurve3,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TubeGeometry,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export interface ZoneGlobe {
  lat: number;
  lng: number;
  /** Rayon de la zone, en degrés */
  rayon: number;
  /** 0 à 1 */
  intensite: number;
}

/** Point lumineux rendu par la carte graphique (ville, signal). */
export interface PointLumineux {
  lat: number;
  lng: number;
  /** Couleur RVB de 0 à 1 */
  couleur: [number, number, number];
  /** Taille en pixels (à l'échelle 1) */
  taille: number;
}

/** Arc lumineux entre deux points du globe (propagation, flux). */
export interface ArcGlobe {
  cle: string;
  de: { lat: number; lng: number };
  vers: { lat: number; lng: number };
  couleur: [number, number, number];
}

export interface Projection {
  x: number;
  y: number;
  /** 0 : caché derrière la Terre, 1 : bien visible */
  visible: number;
}

const MAX_ZONES = 12;
const SOLEIL_VUE = new Vector3(-0.78, 0.4, 0.5).normalize();
const FOND = 0x020409;

/** Latitude / longitude vers un point de la sphère (même repère que les UV de SphereGeometry). */
export function versVecteur(lat: number, lng: number, rayon = 1) {
  const la = (lat * Math.PI) / 180;
  const th = ((lng + 180) * Math.PI) / 180;
  return new Vector3(
    -Math.cos(th) * Math.cos(la) * rayon,
    Math.sin(la) * rayon,
    Math.sin(th) * Math.cos(la) * rayon,
  );
}

/* ------------------------------------------------------------------ */
/* Cache des images : décodées une fois, réutilisées par chaque globe   */
/* ------------------------------------------------------------------ */

type Image = ImageBitmap | HTMLImageElement;
const CACHE = new Map<string, Promise<Image>>();
let hdEnCache = false;

function viaBalise(url: string) {
  return new Promise<Image>((ok, ko) => {
    const img = new window.Image();
    img.onload = () => ok(img);
    img.onerror = ko;
    img.src = url;
  });
}

function chargerImage(url: string): Promise<Image> {
  let p = CACHE.get(url);
  if (!p) {
    p =
      typeof createImageBitmap === 'function'
        ? fetch(url)
            .then((r) => {
              if (!r.ok) throw new Error(url);
              return r.blob();
            })
            // Décodage hors du fil principal, image retournée pour WebGL
            .then((b) => createImageBitmap(b, { imageOrientation: 'flipY' }))
            // Certains cadres (aperçus, iframes) bloquent fetch : on repasse
            // par une balise <img>, toujours autorisée
            .catch(() => viaBalise(url))
        : viaBalise(url);
    CACHE.set(url, p);
    p.catch(() => CACHE.delete(url));
  }
  return p;
}

function enTexture(img: Image, couleur: boolean, anisotropie: number) {
  const t = new Texture(img as HTMLImageElement);
  // Les ImageBitmap sont déjà retournées au décodage
  t.flipY = !(typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap);
  t.colorSpace = couleur ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = anisotropie;
  t.minFilter = LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

const VERTEX_SURFACE = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormale;
  varying vec3 vPosition;
  void main() {
    vUv = uv;
    vec4 monde = modelMatrix * vec4(position, 1.0);
    vPosition = monde.xyz;
    vNormale = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * monde;
  }
`;

const FRAGMENT_TERRE = /* glsl */ `
  uniform sampler2D tJour;
  uniform sampler2D tNuit;
  uniform sampler2D tOceans;
  uniform sampler2D tNuages;
  uniform sampler2D tRelief;
  uniform vec3 uSoleil;
  uniform float uDecalNuages;
  uniform vec2 uTexel;
  uniform float uForceRelief;
  uniform vec4 uZones[${MAX_ZONES}];
  uniform float uIntensites[${MAX_ZONES}];
  uniform int uNbZones;
  uniform vec3 uVert;
  varying vec2 vUv;
  varying vec3 vNormale;
  varying vec3 vPosition;

  void main() {
    vec3 N = normalize(vNormale);
    vec3 V = normalize(cameraPosition - vPosition);

    // Relief : la normale suit les montagnes (Himalaya, Andes, Rocheuses)
    float h = texture2D(tRelief, vUv).r;
    float hx = texture2D(tRelief, vUv + vec2(uTexel.x, 0.0)).r - h;
    float hy = texture2D(tRelief, vUv + vec2(0.0, uTexel.y)).r - h;
    vec3 est = normalize(cross(vec3(0.0, 1.0, 0.0), N) + 1e-5);
    vec3 nord = cross(N, est);
    vec3 Nr = normalize(N - uForceRelief * (hx * est + hy * nord));

    float soleil = dot(N, uSoleil);
    float jour = smoothstep(-0.14, 0.24, soleil);

    // Ombre portée des nuages, décalée vers le soleil
    float nuage = texture2D(tNuages, vUv + vec2(uDecalNuages, 0.0)).r;
    float ombre = 1.0 - 0.38 * texture2D(tNuages, vUv + vec2(uDecalNuages - 0.0016, 0.0009)).r;

    float ocean = texture2D(tOceans, vUv).r;
    vec3 couleur = texture2D(tJour, vUv).rgb;
    // Océans plus profonds, comme sur les maquettes
    couleur = mix(couleur, couleur * vec3(0.36, 0.48, 0.72), ocean * 0.7);
    vec3 diffus = couleur * (max(dot(Nr, uSoleil), 0.0) * 1.12 + 0.015) * ombre;
    // Côté nuit : on devine encore les continents
    diffus += couleur * vec3(0.18, 0.26, 0.45) * 0.07 * (1.0 - jour);

    // Reflet du soleil sur les océans
    vec3 H = normalize(uSoleil + V);
    float reflet = pow(max(dot(N, H), 0.0), 110.0) * ocean * jour;
    diffus += vec3(0.6, 0.78, 1.0) * reflet * 0.38;

    // Lumières des villes côté nuit (+ halo diffus lu dans une mipmap floue)
    vec3 villes = texture2D(tNuit, vUv).rgb;
    vec3 halo = texture2D(tNuit, vUv, 3.0).rgb;
    vec3 nuit = (villes * 2.1 + halo * 0.9) * (1.0 - jour) * (1.0 - 0.55 * nuage);

    // Zones où la tendance monte : terres assombries, villes en vert lumineux
    float zone = 0.0;
    for (int i = 0; i < ${MAX_ZONES}; i++) {
      if (i >= uNbZones) break;
      float d = dot(N, uZones[i].xyz);
      float z = smoothstep(uZones[i].w, mix(uZones[i].w, 1.0, 0.5), d);
      zone = max(zone, z * uIntensites[i]);
    }
    float terre = 1.0 - ocean;
    float zt = zone * terre;
    float eclat = dot(villes, vec3(0.45, 0.4, 0.15));
    float lueur = dot(halo, vec3(0.45, 0.4, 0.15));
    vec3 teinte = diffus * mix(vec3(1.0), vec3(0.42, 0.6, 0.36), zt);
    vec3 vert = uVert * zt * (0.05 + eclat * 4.6 + lueur * 5.0);
    vec3 c = teinte + nuit * (1.0 - zt * 0.8) + vert;

    // Identité « nuit bleue » : toute la Terre passe en camaïeu de bleu.
    // Océans bleu nuit, terres en bleu électrique, nuages et villes en glace.
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    lum = mix(lum, lum * 0.55, ocean);
    vec3 mono = mix(vec3(0.006, 0.02, 0.06), vec3(0.08, 0.3, 0.85), smoothstep(0.0, 0.32, lum));
    mono = mix(mono, vec3(0.78, 0.9, 1.0), smoothstep(0.32, 0.95, lum));
    // Contour des côtes : fine lueur là où terre et mer se touchent
    float cote = 1.0 - abs(ocean * 2.0 - 1.0);
    mono += vec3(0.25, 0.55, 1.0) * cote * 0.18;
    // Méridiens et parallèles tous les 15°, très discrets
    vec2 g = vec2(vUv.x * 24.0, vUv.y * 12.0);
    vec2 gd = abs(fract(g) - 0.5) / fwidth(g);
    float grille = 1.0 - min(min(gd.x, gd.y), 1.0);
    mono += vec3(0.3, 0.6, 1.0) * grille * 0.07;
    c = mono;

    // Atmosphère sur le bord du disque
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    c += vec3(0.25, 0.55, 1.0) * fresnel * (0.12 + 0.7 * smoothstep(-0.35, 0.45, soleil));

    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const FRAGMENT_NUAGES = /* glsl */ `
  uniform sampler2D tNuages;
  uniform vec3 uSoleil;
  uniform float uDecalNuages;
  varying vec2 vUv;
  varying vec3 vNormale;
  varying vec3 vPosition;
  void main() {
    vec3 N = normalize(vNormale);
    float a = texture2D(tNuages, vUv + vec2(uDecalNuages, 0.0)).r;
    float soleil = dot(N, uSoleil);
    float lumiere = smoothstep(-0.2, 0.45, soleil);
    vec3 c = vec3(0.72, 0.86, 1.0) * (0.05 + 0.95 * max(soleil, 0.0));
    gl_FragColor = vec4(c, a * (0.04 + 0.6 * lumiere));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const VERTEX_ATMOSPHERE = /* glsl */ `
  varying vec3 vNormaleVue;
  varying vec3 vNormaleMonde;
  varying vec3 vPositionVue;
  void main() {
    vNormaleVue = normalize(normalMatrix * normal);
    vNormaleMonde = normalize(mat3(modelMatrix) * normal);
    vec4 vue = modelViewMatrix * vec4(position, 1.0);
    vPositionVue = vue.xyz;
    gl_Position = projectionMatrix * vue;
  }
`;

const FRAGMENT_ATMOSPHERE = /* glsl */ `
  uniform vec3 uSoleil;
  uniform float uBord;
  uniform float uPuissance;
  uniform float uForce;
  varying vec3 vNormaleVue;
  varying vec3 vNormaleMonde;
  varying vec3 vPositionVue;
  void main() {
    // 0 au bord extérieur du halo, uBord au bord de la Terre (selon le rayon de vue)
    float x = dot(normalize(vNormaleVue), normalize(vPositionVue));
    float i = pow(clamp(x / uBord, 0.0, 1.0), uPuissance);
    float cote = 0.14 + 0.86 * smoothstep(-0.5, 0.6, dot(vNormaleMonde, uSoleil));
    vec3 c = vec3(0.32, 0.64, 1.0) * i * cote * uForce;
    // Alpha = luminosité : le halo s'ajoute au fond sans jamais l'assombrir
    gl_FragColor = vec4(c, clamp(max(c.b, c.g), 0.0, 1.0));
  }
`;

const VERTEX_POINTS = /* glsl */ `
  attribute vec3 couleur;
  attribute float taille;
  attribute float phase;
  uniform float uTemps;
  uniform float uEchelle;
  varying vec3 vCouleur;
  varying float vFace;
  varying float vPulse;
  void main() {
    vec4 monde = modelMatrix * vec4(position, 1.0);
    vec3 versCam = normalize(cameraPosition - monde.xyz);
    vFace = dot(normalize(monde.xyz), versCam);
    vCouleur = couleur;
    vPulse = 0.75 + 0.25 * sin(uTemps * 2.2 + phase);
    vec4 vue = viewMatrix * monde;
    gl_PointSize = taille * uEchelle * vPulse * (3.2 / -vue.z);
    gl_Position = projectionMatrix * vue;
  }
`;

const FRAGMENT_POINTS = /* glsl */ `
  varying vec3 vCouleur;
  varying float vFace;
  varying float vPulse;
  void main() {
    if (vFace < 0.05) discard;
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    if (d > 1.0) discard;
    // Cœur blanc très lumineux (déclenche la lueur) + halo coloré
    float coeur = smoothstep(0.32, 0.0, d);
    float halo = pow(1.0 - d, 2.2);
    vec3 col = vCouleur * halo * 1.4 + vec3(1.0) * coeur * 2.2;
    float a = clamp(halo + coeur, 0.0, 1.0) * smoothstep(0.05, 0.25, vFace);
    gl_FragColor = vec4(col * a, a);
  }
`;

const VERTEX_ARC = /* glsl */ `
  varying float vT;
  void main() {
    vT = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_ARC = /* glsl */ `
  uniform vec3 uCouleur;
  uniform float uProgression;
  uniform float uTemps;
  varying float vT;
  void main() {
    if (vT > uProgression) discard;
    // Trait discret + une impulsion lumineuse qui file vers l'arrivée
    float pulse = smoothstep(0.12, 0.0, abs(fract(vT - uTemps * 0.35) - 0.5) - 0.38);
    float tete = smoothstep(0.08, 0.0, uProgression - vT) * step(uProgression, 0.999);
    float i = 0.35 + pulse * 1.6 + tete * 2.5;
    float bords = smoothstep(0.0, 0.06, vT) * smoothstep(1.0, 0.94, vT);
    gl_FragColor = vec4(uCouleur * i * bords, 1.0);
  }
`;

const VERTEX_ETOILES = /* glsl */ `
  attribute float taille;
  attribute float phase;
  uniform float uTemps;
  uniform float uEchelle;
  varying float vEclat;
  void main() {
    vEclat = 0.55 + 0.45 * sin(uTemps * (0.6 + phase * 0.2) + phase * 7.0);
    vec4 vue = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = taille * uEchelle;
    gl_Position = projectionMatrix * vue;
  }
`;

const FRAGMENT_ETOILES = /* glsl */ `
  varying float vEclat;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float a = pow(1.0 - d, 2.5) * vEclat;
    gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * a, a);
  }
`;

export class SceneGlobe {
  private renderer: WebGLRenderer;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private scene = new Scene();
  private camera = new PerspectiveCamera(32, 1, 0.05, 200);
  private controles: OrbitControls;
  private matTerre: ShaderMaterial;
  private matNuages: ShaderMaterial;
  private matPoints: ShaderMaterial;
  private matEtoiles: ShaderMaterial;
  private points: Points;
  private arcs = new Map<
    string,
    { mesh: Mesh<TubeGeometry, ShaderMaterial>; naissance: number }
  >();
  private groupeArcs = new Group();
  private donneesPoints: PointLumineux[] = [];
  private image = 0;
  private largeur = 1;
  private hauteur = 1;
  private decalage = { x: 0, y: 0 };
  private decalageCible = { x: 0, y: 0 };
  private observateur: ResizeObserver;
  private reprise: ReturnType<typeof setTimeout> | undefined;
  private rotationAuto: boolean;
  private vol: {
    de: Vector3;
    vers: Vector3;
    distDe: number;
    distVers: number;
    debut: number;
    duree: number;
  } | null = null;
  private temps = performance.now();
  private soleil = new Vector3();
  private auDetruire: (() => void)[] = [];
  private detruit = false;
  private anisotropie: number;
  // Résolution adaptative
  private ratioMax: number;
  private ratio: number;
  // Fluidité : intro lancée seulement quand tout est prêt, rotation qui
  // démarre en douceur, HD chargée quand rien ne bouge
  private introEnAttente: {
    lat: number;
    lng: number;
    distance: number;
  } | null = null;
  private pretDepuis = 0;
  private dernierChangementRatio = 0;
  private rampe = 0;
  private hdDemandee = false;
  private interaction = false;
  private dureesImages: number[] = [];
  /** Appelé à chaque image : le composant React y place les marqueurs HTML. */
  onImage: (() => void) | null = null;

  constructor(
    private conteneur: HTMLElement,
    canvas: HTMLCanvasElement,
    private options: {
      dossierTextures: string;
      rotationAuto: boolean;
      onPret?: () => void;
      /** Arrivée animée depuis l'espace (accueil) */
      intro?: boolean;
    },
  ) {
    this.rotationAuto = options.rotationAuto;
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false, // l'anticrénelage est fait par le composer (MSAA)
      alpha: false,
      powerPreference: 'high-performance',
    });
    // 1,5 suffit pour un rendu net : au-delà, le coût (MSAA + halo) explose
    this.ratioMax = Math.min(window.devicePixelRatio || 1, 2);
    this.ratio = Math.min(this.ratioMax, 1.5);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.setClearColor(FOND, 1);
    this.anisotropie = this.renderer.capabilities.getMaxAnisotropy();

    // Rendu en plusieurs passes : scène (HDR, MSAA) → lueur → sortie
    const cible = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      samples: 4,
    });
    this.composer = new EffectComposer(this.renderer, cible);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new Vector2(1, 1), 0.42, 0.38, 0.92);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    // Textures : provisoires (noires) puis remplacées dès qu'elles arrivent
    const vide = () => new Texture();
    const zones = Array.from({ length: MAX_ZONES }, () => new Vector4());
    this.matTerre = new ShaderMaterial({
      vertexShader: VERTEX_SURFACE,
      fragmentShader: FRAGMENT_TERRE,
      uniforms: {
        tJour: { value: vide() },
        tNuit: { value: vide() },
        tOceans: { value: vide() },
        tNuages: { value: vide() },
        tRelief: { value: vide() },
        uSoleil: { value: this.soleil },
        uDecalNuages: { value: 0 },
        uTexel: { value: new Vector2(1 / 2048, 1 / 1024) },
        uForceRelief: { value: 2.2 },
        uZones: { value: zones },
        uIntensites: { value: new Array(MAX_ZONES).fill(0) },
        uNbZones: { value: 0 },
        uVert: { value: new Vector3(0.45, 1.0, 0.22) },
      },
    });
    this.matNuages = new ShaderMaterial({
      vertexShader: VERTEX_SURFACE,
      fragmentShader: FRAGMENT_NUAGES,
      transparent: true,
      depthWrite: false,
      uniforms: {
        tNuages: { value: this.matTerre.uniforms.tNuages.value },
        uSoleil: { value: this.soleil },
        uDecalNuages: { value: 0 },
      },
    });
    // Deux halos : un liseré bleu net collé au bord, et une brume plus large
    const halo = (rayon: number, puissance: number, force: number) =>
      new Mesh(
        new SphereGeometry(rayon, 96, 72),
        new ShaderMaterial({
          vertexShader: VERTEX_ATMOSPHERE,
          fragmentShader: FRAGMENT_ATMOSPHERE,
          side: BackSide,
          blending: AdditiveBlending,
          premultipliedAlpha: true,
          transparent: true,
          depthWrite: false,
          uniforms: {
            uSoleil: { value: this.soleil },
            uBord: { value: Math.sqrt(1 - 1 / (rayon * rayon)) },
            uPuissance: { value: puissance },
            uForce: { value: force },
          },
        }),
      );

    const terre = new Group();
    terre.add(new Mesh(new SphereGeometry(1, 256, 192), this.matTerre));
    const nuages = new Mesh(new SphereGeometry(1.007, 128, 96), this.matNuages);
    nuages.renderOrder = 1;
    terre.add(nuages);
    terre.add(halo(1.022, 1.4, 1.55));
    terre.add(halo(1.14, 2.6, 0.3));
    this.scene.add(terre);

    // Points lumineux (villes) : une seule géométrie, rendue d'un coup
    this.matPoints = new ShaderMaterial({
      vertexShader: VERTEX_POINTS,
      fragmentShader: FRAGMENT_POINTS,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      premultipliedAlpha: true,
      uniforms: { uTemps: { value: 0 }, uEchelle: { value: this.ratio } },
    });
    this.points = new Points(new BufferGeometry(), this.matPoints);
    this.points.renderOrder = 2;
    this.points.frustumCulled = false;
    this.scene.add(this.points);
    this.groupeArcs.renderOrder = 3;
    this.scene.add(this.groupeArcs);

    // Ciel étoilé qui scintille (suit la rotation : effet de profondeur)
    const positions: number[] = [];
    const tailles: number[] = [];
    const phases: number[] = [];
    for (let i = 0; i < 3500; i++) {
      const v = new Vector3(
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
      ).normalize();
      positions.push(v.x * 60, v.y * 60, v.z * 60);
      tailles.push(Math.random() < 0.06 ? 3.2 : 1 + Math.random() * 1.4);
      phases.push(Math.random() * 6.28);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geo.setAttribute('taille', new Float32BufferAttribute(tailles, 1));
    geo.setAttribute('phase', new Float32BufferAttribute(phases, 1));
    this.matEtoiles = new ShaderMaterial({
      vertexShader: VERTEX_ETOILES,
      fragmentShader: FRAGMENT_ETOILES,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      premultipliedAlpha: true,
      uniforms: { uTemps: { value: 0 }, uEchelle: { value: this.ratio } },
    });
    this.scene.add(new Points(geo, this.matEtoiles));

    // Caméra et contrôles : glisser pour tourner, molette / pincement pour zoomer
    this.camera.position.copy(versVecteur(30, 20, 3));
    this.controles = new OrbitControls(this.camera, canvas);
    this.controles.enablePan = false;
    this.controles.enableDamping = true;
    this.controles.dampingFactor = 0.06;
    this.controles.rotateSpeed = 0.45;
    this.controles.zoomSpeed = 0.7;
    this.controles.minDistance = 1.35;
    this.controles.maxDistance = 6;
    // La rotation automatique démarre après l'intro, en accélérant doucement
    this.controles.autoRotate = false;
    this.controles.autoRotateSpeed = 0;
    const debut = () => {
      clearTimeout(this.reprise);
      this.interaction = true;
      this.controles.autoRotate = false;
      this.introEnAttente = null;
      this.vol = null;
    };
    const fin = () => {
      clearTimeout(this.reprise);
      this.interaction = false;
      if (this.rotationAuto) {
        this.reprise = setTimeout(() => this.lancerRotation(), 2500);
      }
    };
    this.controles.addEventListener('start', debut);
    this.controles.addEventListener('end', fin);

    this.observateur = new ResizeObserver(() => this.redimensionner());
    this.observateur.observe(conteneur);
    this.redimensionner();

    void this.chargerTextures();

    const boucle = () => {
      this.image = requestAnimationFrame(boucle);
      this.dessiner();
    };
    this.image = requestAnimationFrame(boucle);

    // Pas de rendu quand l'onglet est caché ou que le globe est sorti de
    // l'écran (en faisant défiler le fil) : le défilement reste fluide
    let enVue = true;
    const visibilite = () => {
      cancelAnimationFrame(this.image);
      if (!document.hidden && enVue) {
        this.temps = performance.now();
        this.image = requestAnimationFrame(boucle);
      }
    };
    document.addEventListener('visibilitychange', visibilite);
    this.auDetruire.push(() =>
      document.removeEventListener('visibilitychange', visibilite),
    );
    if (typeof IntersectionObserver !== 'undefined') {
      const obs = new IntersectionObserver(([e]) => {
        if (e.isIntersecting === enVue) return;
        enVue = e.isIntersecting;
        visibilite();
      });
      obs.observe(this.renderer.domElement);
      this.auDetruire.push(() => obs.disconnect());
    }
  }

  /* ---------------------------------------------------------------- */
  /* Textures                                                          */
  /* ---------------------------------------------------------------- */

  private async chargerTextures() {
    const dossier = this.options.dossierTextures;
    // Si la HD a déjà été chargée (page précédente), on l'affiche directement
    const hd = hdEnCache;
    const noms = {
      tJour: hd ? 'terre-jour-8k.jpg' : 'terre-jour.jpg',
      tNuit: hd ? 'terre-nuit-8k.jpg' : 'terre-nuit.jpg',
      tOceans: 'oceans.jpg',
      tNuages: 'nuages.jpg',
      tRelief: 'relief.jpg',
    };
    try {
      const images = await Promise.all(
        Object.values(noms).map((n) => chargerImage(`${dossier}/${n}`)),
      );
      if (this.detruit) return;
      const cles = Object.keys(noms) as (keyof typeof noms)[];
      cles.forEach((cle, i) => {
        const t = enTexture(
          images[i],
          cle === 'tJour' || cle === 'tNuit',
          this.anisotropie,
        );
        if (cle === 'tNuages') t.wrapS = RepeatWrapping;
        this.remplacer(cle, t);
      });
      // Envoie tout à la carte graphique et compile les shaders AVANT
      // d'afficher : la première seconde d'animation reste fluide
      Object.values(this.matTerre.uniforms).forEach((u) => {
        if (u.value instanceof Texture) this.renderer.initTexture(u.value);
      });
      try {
        await this.renderer.compileAsync(this.scene, this.camera);
      } catch {
        this.renderer.compile(this.scene, this.camera);
      }
      if (this.detruit) return;
      this.composer.render(0);
      this.pretDepuis = performance.now();
      this.options.onPret?.();
      // L'intro démarre deux images plus tard, une fois le globe affiché
      requestAnimationFrame(() =>
        requestAnimationFrame(() => this.demarrerIntro()),
      );
      // 8K désactivée : l'envoi d'une texture 8K à la carte graphique gèle
      // l'image ~100 ms, et le globe monochrome n'en a pas besoin
      this.hdDemandee = false;
    } catch {
      // Une texture manque : le globe reste affiché avec ce qu'il a
      this.pretDepuis = performance.now();
      this.options.onPret?.();
      this.demarrerIntro();
    }
  }

  private remplacer(cle: string, t: Texture) {
    const u = this.matTerre.uniforms;
    const ancienne = u[cle].value as Texture;
    u[cle].value = t;
    if (cle === 'tNuages') this.matNuages.uniforms.tNuages.value = t;
    ancienne.dispose();
  }

  /**
   * Haute définition : une fois l'intro finie, charge la Terre (jour et nuit)
   * en 8K. Le décodage se fait hors du fil principal ; l'envoi à la carte
   * graphique se fait une texture à la fois, quand le globe est immobile ou
   * tourne lentement, pour éviter tout à-coup.
   */
  private passerEnHd() {
    const max = this.renderer.capabilities.maxTextureSize;
    if (max < 8192 || window.innerWidth < 700) return;
    const dossier = this.options.dossierTextures;
    const noms: [string, string][] = [
      ['tJour', 'terre-jour-8k.jpg'],
      ['tNuit', 'terre-nuit-8k.jpg'],
    ];
    void Promise.all(noms.map(([, n]) => chargerImage(`${dossier}/${n}`)))
      .then((images) => {
        hdEnCache = true;
        let i = 0;
        const suivante = () => {
          if (this.detruit || i >= noms.length) return;
          // On attend que la caméra ne vole pas et que personne ne la manipule
          if (this.vol || this.interaction) {
            setTimeout(suivante, 400);
            return;
          }
          const t = enTexture(images[i], true, this.anisotropie);
          this.renderer.initTexture(t);
          this.remplacer(noms[i][0], t);
          i += 1;
          setTimeout(suivante, 900);
        };
        setTimeout(suivante, 300);
      })
      .catch(() => {
        // Pas de HD : on reste en 4K
      });
  }

  /** Lance la rotation automatique avec une accélération douce. */
  private lancerRotation() {
    if (!this.rotationAuto) return;
    this.rampe = 0;
    this.controles.autoRotateSpeed = 0;
    this.controles.autoRotate = true;
  }

  /** Arrivée depuis l'espace, lancée quand tout est prêt. */
  private demarrerIntro() {
    const d = this.introEnAttente;
    this.introEnAttente = null;
    if (d) this.volerVers(d.lat, d.lng, d.distance, 3200);
    else this.lancerRotation();
  }

  /* ---------------------------------------------------------------- */
  /* Réglages publics                                                  */
  /* ---------------------------------------------------------------- */

  /**
   * Décale le globe dans le cadre (fractions de la largeur et de la hauteur).
   * Le premier appel place le globe ; les suivants le font glisser.
   */
  setDecalage(x: number, y: number, anime = true) {
    this.decalageCible = { x, y };
    if (!anime) {
      this.decalage = { x, y };
      this.appliquerDecalage();
    }
  }

  setZoomMolette(actif: boolean) {
    this.controles.enableZoom = actif;
  }

  /** Active ou coupe le glisser (au doigt, laisse la page défiler). */
  setInteractif(actif: boolean) {
    this.controles.enabled = actif;
    this.renderer.domElement.style.touchAction = actif ? 'none' : 'pan-y';
  }

  setRotationAuto(actif: boolean) {
    this.rotationAuto = actif;
    if (actif) this.lancerRotation();
    else this.controles.autoRotate = false;
  }

  setZones(zones: ZoneGlobe[]) {
    const u = this.matTerre.uniforms;
    const liste = zones.slice(0, MAX_ZONES);
    liste.forEach((z, i) => {
      const v = versVecteur(z.lat, z.lng);
      (u.uZones.value as Vector4[])[i].set(
        v.x,
        v.y,
        v.z,
        Math.cos((z.rayon * Math.PI) / 180),
      );
      (u.uIntensites.value as number[])[i] = z.intensite;
    });
    u.uNbZones.value = liste.length;
  }

  /** Remplace les points lumineux (villes). */
  setPoints(points: PointLumineux[]) {
    this.donneesPoints = points;
    const pos: number[] = [];
    const col: number[] = [];
    const tai: number[] = [];
    const pha: number[] = [];
    points.forEach((p, i) => {
      const v = versVecteur(p.lat, p.lng, 1.004);
      pos.push(v.x, v.y, v.z);
      col.push(...p.couleur);
      tai.push(p.taille);
      pha.push((i * 2.399) % 6.28);
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('couleur', new Float32BufferAttribute(col, 3));
    g.setAttribute('taille', new Float32BufferAttribute(tai, 1));
    g.setAttribute('phase', new Float32BufferAttribute(pha, 1));
    this.points.geometry.dispose();
    this.points.geometry = g;
  }

  /**
   * Arcs lumineux : les nouveaux arcs se tracent en 1 s, ceux qui ont
   * disparu de la liste sont retirés.
   */
  setArcs(arcs: ArcGlobe[]) {
    const garder = new Set(arcs.map((a) => a.cle));
    for (const [cle, a] of this.arcs) {
      if (!garder.has(cle)) {
        this.groupeArcs.remove(a.mesh);
        a.mesh.geometry.dispose();
        a.mesh.material.dispose();
        this.arcs.delete(cle);
      }
    }
    for (const a of arcs) {
      if (this.arcs.has(a.cle)) continue;
      const de = versVecteur(a.de.lat, a.de.lng, 1.003);
      const vers = versVecteur(a.vers.lat, a.vers.lng, 1.003);
      const distance = de.distanceTo(vers);
      const milieu = de
        .clone()
        .add(vers)
        .normalize()
        .multiplyScalar(1.003 + distance * 0.42);
      const courbe = new QuadraticBezierCurve3(de, milieu, vers);
      const mat = new ShaderMaterial({
        vertexShader: VERTEX_ARC,
        fragmentShader: FRAGMENT_ARC,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uCouleur: { value: new Color(...a.couleur) },
          uProgression: { value: 0 },
          uTemps: { value: 0 },
        },
      });
      const mesh = new Mesh(new TubeGeometry(courbe, 64, 0.0035, 6), mat);
      mesh.renderOrder = 3;
      this.groupeArcs.add(mesh);
      this.arcs.set(a.cle, { mesh, naissance: performance.now() });
    }
  }

  /** Place la caméra face à un point (sans animation). */
  placer(lat: number, lng: number, distance: number) {
    this.vol = null;
    this.camera.position.copy(versVecteur(lat, lng, distance));
    this.controles.update();
    if (this.options.intro && !this.pretDepuis) {
      // Arrivée depuis l'espace : la Terre grossit en tournant (lancée
      // seulement quand les textures et les shaders sont prêts)
      this.camera.position.copy(
        versVecteur(lat + 14, lng - 60, distance * 2.6),
      );
      this.controles.update();
      this.introEnAttente = { lat, lng, distance };
    }
  }

  /** Vole jusqu'à un point du globe. */
  volerVers(lat: number, lng: number, distance?: number, duree = 1400) {
    clearTimeout(this.reprise);
    this.controles.autoRotate = false;
    const distDe = this.camera.position.length();
    this.vol = {
      de: this.camera.position.clone().normalize(),
      vers: versVecteur(lat, lng).normalize(),
      distDe,
      distVers: distance ?? distDe,
      debut: performance.now(),
      duree,
    };
  }

  /** Zoom avant (facteur < 1) ou arrière (> 1), avec les boutons + et −. */
  zoomer(facteur: number) {
    const d = Math.min(
      this.controles.maxDistance,
      Math.max(
        this.controles.minDistance,
        this.camera.position.length() * facteur,
      ),
    );
    const dir = this.camera.position.clone().normalize();
    this.vol = {
      de: dir,
      vers: dir.clone(),
      distDe: this.camera.position.length(),
      distVers: d,
      debut: performance.now(),
      duree: 450,
    };
  }

  /** Position à l'écran (en px, dans le conteneur) d'un point du globe. */
  projeter(lat: number, lng: number, altitude = 1.012): Projection {
    const p = versVecteur(lat, lng, altitude);
    const versCamera = this.camera.position.clone().sub(p).normalize();
    const face = p.clone().normalize().dot(versCamera);
    const ecran = p.clone().project(this.camera);
    return {
      x: ((ecran.x + 1) / 2) * this.largeur,
      y: ((1 - ecran.y) / 2) * this.hauteur,
      visible: Math.min(1, Math.max(0, (face - 0.02) / 0.18)),
    };
  }

  /** Index du point lumineux le plus proche d'un clic (ou -1). */
  pointSous(x: number, y: number, rayon = 16) {
    let meilleur = -1;
    let dMin = rayon * rayon;
    this.donneesPoints.forEach((p, i) => {
      const e = this.projeter(p.lat, p.lng, 1.004);
      if (e.visible < 0.3) return;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d < dMin) {
        dMin = d;
        meilleur = i;
      }
    });
    return meilleur;
  }

  detruire() {
    this.detruit = true;
    cancelAnimationFrame(this.image);
    clearTimeout(this.reprise);
    this.observateur.disconnect();
    this.auDetruire.forEach((f) => f());
    this.controles.dispose();
    this.setArcs([]);
    this.scene.traverse((o) => {
      if (o instanceof Mesh || o instanceof Points) {
        o.geometry.dispose();
        const m = o.material as ShaderMaterial;
        Object.values(m.uniforms ?? {}).forEach((u) => {
          if (u.value instanceof Texture) u.value.dispose();
        });
        m.dispose();
      }
    });
    this.composer.dispose();
    this.renderer.dispose();
  }

  /* ---------------------------------------------------------------- */
  /* Rendu                                                             */
  /* ---------------------------------------------------------------- */

  private redimensionner() {
    this.largeur = Math.max(1, this.conteneur.clientWidth);
    this.hauteur = Math.max(1, this.conteneur.clientHeight);
    this.renderer.setSize(this.largeur, this.hauteur, false);
    this.composer.setPixelRatio(this.ratio);
    this.composer.setSize(this.largeur, this.hauteur);
    this.camera.aspect = this.largeur / this.hauteur;
    this.appliquerDecalage();
  }

  private appliquerDecalage() {
    const { x, y } = this.decalage;
    if (x === 0 && y === 0) {
      this.camera.clearViewOffset();
    } else {
      this.camera.setViewOffset(
        this.largeur,
        this.hauteur,
        -x * this.largeur,
        -y * this.hauteur,
        this.largeur,
        this.hauteur,
      );
    }
    this.camera.updateProjectionMatrix();
  }

  /** Baisse la résolution si l'ordinateur peine, la remonte s'il est à l'aise. */
  private adapterResolution(dt: number) {
    const maintenant = performance.now();
    if (
      !this.pretDepuis ||
      this.vol ||
      maintenant - this.pretDepuis < 5000 ||
      maintenant - this.dernierChangementRatio < 6000
    ) {
      this.dureesImages = [];
      return;
    }
    this.dureesImages.push(dt);
    if (this.dureesImages.length < 90) return;
    const moyenne =
      this.dureesImages.reduce((a, b) => a + b, 0) / this.dureesImages.length;
    this.dureesImages = [];
    let ratio = this.ratio;
    if (moyenne > 0.02 && ratio > 1) ratio = Math.max(1, ratio - 0.25);
    else if (moyenne < 0.011 && ratio < this.ratioMax)
      ratio = Math.min(this.ratioMax, ratio + 0.25);
    if (ratio !== this.ratio) {
      this.dernierChangementRatio = maintenant;
      this.ratio = ratio;
      this.renderer.setPixelRatio(ratio);
      this.matPoints.uniforms.uEchelle.value = ratio;
      this.matEtoiles.uniforms.uEchelle.value = ratio;
      this.redimensionner();
    }
  }

  private dessiner() {
    const maintenant = performance.now();
    const brut = (maintenant - this.temps) / 1000;
    const dt = Math.min(0.05, brut);
    this.temps = maintenant;
    this.adapterResolution(dt);

    // Une image lente (onglet en arrière-plan, envoi de texture) ne doit pas
    // faire sauter l'animation : on décale le départ du vol d'autant
    if (this.vol && brut > 0.05) this.vol.debut += (brut - 0.016) * 1000;

    if (this.vol) {
      const t = Math.min(1, (maintenant - this.vol.debut) / this.vol.duree);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const dir = this.vol.de.clone().lerp(this.vol.vers, e);
      if (dir.lengthSq() < 1e-6) dir.copy(this.vol.vers);
      dir.normalize();
      const dist = this.vol.distDe + (this.vol.distVers - this.vol.distDe) * e;
      this.camera.position.copy(dir.multiplyScalar(dist));
      if (t >= 1) {
        this.vol = null;
        this.lancerRotation();
        if (this.hdDemandee) {
          this.hdDemandee = false;
          setTimeout(() => this.passerEnHd(), 600);
        }
      }
    }
    // La rotation automatique accélère en 2 s jusqu'à sa vitesse de croisière
    if (this.controles.autoRotate && this.rampe < 1) {
      this.rampe = Math.min(1, this.rampe + dt / 2);
      const r = this.rampe * this.rampe * (3 - 2 * this.rampe);
      this.controles.autoRotateSpeed = 0.35 * r;
    }
    this.controles.update(dt);

    // Glissement doux du globe vers son nouveau cadrage
    const dx = this.decalageCible.x - this.decalage.x;
    const dy = this.decalageCible.y - this.decalage.y;
    if (Math.abs(dx) + Math.abs(dy) > 0.0005) {
      const k = 1 - Math.pow(0.002, Math.min(dt, 0.05));
      this.decalage.x += dx * k;
      this.decalage.y += dy * k;
      this.appliquerDecalage();
    }

    // Soleil fixe par rapport à la caméra
    this.soleil.copy(SOLEIL_VUE).applyQuaternion(this.camera.quaternion);

    const secondes = maintenant / 1000;
    const decal = secondes * 0.0009;
    this.matTerre.uniforms.uDecalNuages.value = decal;
    this.matNuages.uniforms.uDecalNuages.value = decal;
    this.matPoints.uniforms.uTemps.value = secondes;
    this.matEtoiles.uniforms.uTemps.value = secondes;
    for (const a of this.arcs.values()) {
      const u = a.mesh.material.uniforms;
      u.uProgression.value = Math.min(1, (maintenant - a.naissance) / 1100);
      u.uTemps.value = secondes;
    }

    this.composer.render(dt);
    this.onImage?.();
  }
}
