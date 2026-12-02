import {
  BlocReponse,
  Fleche,
  PastilleDecision,
} from '@/app/components/Decision';
import { avisParTendance } from '@/lib/analyses';
import { decision, type Opportunite } from '@/lib/lecture';
import { nomCourt, variation12Mois } from '@/lib/modele';
import { getTrends } from '@/lib/trends';

export const dynamic = 'force-dynamic';

const COULEURS: [string, string, string][] = [
  ['Espace', '#020409', 'Fond de toutes les pages'],
  ['Surface', '#0b1222', 'Cartes et panneaux'],
  ['Texte', '#f4f6fa', 'Texte principal'],
  ['Texte secondaire', 'rgb(244 246 250 / .65)', 'Aides, métadonnées'],
  ['Accent', '#5b9bff', 'Action principale, sélection'],
  ['Opportunité', '#7fb3ff', 'Décision : à lancer'],
  ['À confirmer', '#f3c98b', 'Décision : à confirmer'],
  ['Fenêtre passée', '#f2a39b', 'Décision : ne pas lancer, baisse'],
];

const PRINCIPES: [string, string][] = [
  [
    'La décision d’abord',
    'Chaque tendance affiche sa décision (à lancer, à confirmer, ne pas lancer) avant les chiffres.',
  ],
  [
    'Une question, une réponse',
    'Chaque bloc commence par la question métier et y répond en une phrase.',
  ],
  [
    'Une action principale',
    'Un seul bouton bleu par écran : lancer, proposer, continuer.',
  ],
  ['Trois chiffres maximum', 'Au-delà, le détail va dans un onglet.'],
  [
    'Pas de bruit',
    'Pas de surtitre inutile, pas de pastille décorative, pas de texte qui répète le titre.',
  ],
  ['Le globe répond', 'Tout pays cité est cliquable et fait tourner le globe.'],
];

const TYPO: [string, string, string][] = [
  ['ds-display', 'Display · 52', 'Les tendances'],
  ['ds-h1', 'Titre 1 · 40', 'Mes tendances'],
  ['ds-h2', 'Titre 2 · 26', 'Opportunité à saisir'],
  ['ds-h3', 'Titre 3 · 18', 'Les signaux'],
  ['ds-corps', 'Corps · 15', 'Présenter la boisson en co-création client.'],
  ['ds-micro', 'Micro · 12', 'Faut-il la lancer ?'],
];

function Bloc({
  titre,
  sous,
  children,
}: {
  titre: string;
  sous?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-14">
      <h2 className="ds-h2">{titre}</h2>
      {sous && <p className="mt-1 ds-corps text-texte/65">{sous}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Design system G16 : la page de référence de l'équipe Product. */
export default async function DesignSystem() {
  const trends = await getTrends();
  const avis = await avisParTendance(trends);
  const reco = (id: string) => avis[id]?.recommandation;
  // Un exemple réel de chaque décision
  const exemples = (['favorable', 'a-confirmer', 'passee'] as Opportunite[])
    .map((k) =>
      trends.find(
        (t) =>
          decision(t, reco(t.id)).opportunite === k &&
          (k !== 'passee' || variation12Mois(t) < 0),
      ),
    )
    .filter((t) => t !== undefined);

  return (
    <main className="mx-auto max-w-[1100px] px-4 pt-28 pb-16 sm:px-6 sm:pt-36">
      <p className="ds-micro">Référence interne · G16</p>
      <h1 className="ds-h1 mt-2">Design system</h1>
      <p className="mt-4 max-w-[640px] ds-corps text-texte/75">
        Les règles qui gardent la plateforme claire : une décision visible
        d’abord, une seule action principale par écran, et le moins de bruit
        possible.
      </p>

      <Bloc
        titre="Principes"
        sous="À vérifier sur chaque écran avant de le livrer."
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {PRINCIPES.map(([t, d]) => (
            <li key={t} className="ds-carte p-5">
              <p className="ds-h3">{t}</p>
              <p className="mt-1 ds-petit text-texte/70">{d}</p>
            </li>
          ))}
        </ul>
      </Bloc>

      <Bloc
        titre="Couleurs"
        sous="Trois couleurs de décision, une couleur d’action. Jamais de couleur décorative."
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COULEURS.map(([n, v, u]) => (
            <li key={n} className="ds-carte overflow-hidden">
              <span className="block h-20" style={{ background: v }} />
              <span className="block p-3">
                <span className="block ds-petit">{n}</span>
                <span className="block ds-micro">{u}</span>
              </span>
            </li>
          ))}
        </ul>
      </Bloc>

      <Bloc
        titre="Typographie"
        sous="Une seule famille (Manrope), six tailles."
      >
        <div className="ds-carte divide-y divide-white/10">
          {TYPO.map(([c, l, x]) => (
            <div
              key={c}
              className="flex flex-wrap items-baseline gap-x-6 gap-y-1 p-4"
            >
              <span className="w-32 shrink-0 ds-micro">{l}</span>
              <span className={c}>{x}</span>
            </div>
          ))}
        </div>
      </Bloc>

      <Bloc
        titre="Boutons"
        sous="Primaire pour l’action qui fait avancer, secondaire pour naviguer, discret pour le reste."
      >
        <div className="ds-carte flex flex-wrap items-center gap-3 p-5">
          <button type="button" className="ds-btn ds-btn-primaire group">
            Lancer avec les équipes
            <Fleche />
          </button>
          <button type="button" className="ds-btn ds-btn-blanc group">
            Voir la fiche
            <Fleche />
          </button>
          <button type="button" className="ds-btn ds-btn-ghost">
            Modifier
          </button>
          <button type="button" className="ds-btn ds-btn-ghost" disabled>
            Désactivé
          </button>
        </div>
      </Bloc>

      <Bloc
        titre="Décision"
        sous="La même pastille partout : feed, fiche, Mes tendances, fenêtre de lancement."
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {exemples.map((t) => (
            <div key={t.id} className="ds-carte p-5">
              <PastilleDecision trend={t} recommandation={reco(t.id)} />
              <p className="mt-3 ds-h3">{nomCourt(t)}</p>
              <p className="mt-1 ds-petit text-texte/65">
                {decision(t, reco(t.id)).raison}
              </p>
            </div>
          ))}
        </div>
      </Bloc>

      <Bloc
        titre="Bloc réponse"
        sous="En tête de chaque onglet de fiche : question, réponse, trois chiffres au plus."
      >
        <BlocReponse
          question="Faut-il la lancer ?"
          titre="Opportunité à saisir"
          texte="Présenter la boisson en co-création client, en visant le Royaume-Uni."
          faits={[
            ['Intérêt 12 mois', '+48 %'],
            ['Arôme', 'À créer'],
            ['Prêt en', '≈ 6 mois'],
          ]}
        />
      </Bloc>

      <Bloc titre="Parcours" sous="Quatre étapes, toujours dans cet ordre.">
        <ol className="ds-etapes ds-etapes-grand">
          {[
            ['1', 'Repérer', 'Globe, feed ou brief'],
            ['2', 'Décider', 'Fiche : question puis réponse'],
            ['3', 'Lancer', 'Client, équipes, message'],
            ['4', 'Suivre', 'Statut dans Mes tendances et Mes briefs'],
          ].map(([n, t, d]) => (
            <li key={n}>
              <span>{n}</span>
              <b>{t}</b>
              <i>{d}</i>
            </li>
          ))}
        </ol>
      </Bloc>
    </main>
  );
}
