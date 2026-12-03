import Link from 'next/link';
import { CREDITS_PHOTOS } from '@/lib/photos';

export const metadata = { title: 'À propos — Trend Intelligence' };

const LIGNES: {
  quoi: string;
  statut: 'Réel' | 'Simulé' | 'IA';
  detail: string;
}[] = [
  {
    quoi: 'Scores, sous-scores et courbes des 35 tendances',
    statut: 'Réel',
    detail:
      'Toutes les tendances du site viennent de l’API de l’équipe Data (yuzu, matcha, ube, PDRN, ambroxan, chili crisp…). Calculées à partir de Google Trends (France), Wikipedia et Google News, lues en direct ; la base garde la dernière réponse si l’API ne répond pas.',
  },
  {
    quoi: 'Photos des tendances',
    statut: 'Simulé',
    detail:
      'Visuels de l’équipe design ; pour les tendances ajoutées depuis l’API Data, photos proches recadrées et reteintées, ou photos libres de Wikimedia Commons (crédits en bas de page).',
  },
  {
    quoi: 'Catalogue d’arômes Givaudan',
    statut: 'Simulé',
    detail:
      'Disponibilité, prix, délais et risques de récolte sont fictifs : nous n’avons pas accès au vrai catalogue.',
  },
  {
    quoi: 'Explications et recommandations',
    statut: 'IA',
    detail:
      'Rédigées par l’IA de l’équipe Data (qwen2.5:7b, sur leur poste) à partir des chiffres, puis servies par leur API. Le site ne rappelle pas l’IA : il n’y a pas de carte graphique gratuite en ligne. L’IA ne calcule jamais le score.',
  },
  {
    quoi: 'Pays sur le globe, notes aromatiques, descriptions, pistes produit',
    statut: 'Simulé',
    detail:
      'Les données Data portent sur la France ; les pays et les idées produit illustrent le parcours.',
  },
  {
    quoi: 'Briefs clients, envois aux équipes, notifications, compte',
    statut: 'Simulé',
    detail:
      'Briefs inventés (Salesforce non branché) ; « Lancer avec les équipes » n’envoie rien : l’envoi reste dans votre navigateur.',
  },
];

const COULEUR = {
  Réel: 'bg-lueur/15 text-lueur ring-lueur/30',
  Simulé: 'bg-white/10 text-brume ring-bord',
  IA: 'bg-ambre/15 text-ambre ring-ambre/30',
};

export default function APropos() {
  return (
    <main className="mx-auto max-w-4xl px-4 pt-28 pb-10 sm:px-6 sm:pt-32">
      <Link href="/" className="text-sm text-brume hover:text-texte">
        ← Fil du jour
      </Link>
      <h1 className="mt-4 text-4xl font-normal">À propos de ce prototype</h1>
      <p className="mt-3 max-w-2xl text-lg text-texte/80">
        Trend Intelligence aide une cheffe de produit Givaudan à savoir si une
        tendance va durer, et quel arôme proposer. Voici ce qui est réel et ce
        qui est simulé.
      </p>

      <section aria-labelledby="donnees" className="mt-10">
        <h2 id="donnees" className="text-2xl font-normal">
          Les données
        </h2>
        <ul className="mt-4 space-y-3">
          {LIGNES.map((l) => (
            <li key={l.quoi} className="verre p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${COULEUR[l.statut]}`}
                >
                  {l.statut}
                </span>
                <span className="font-medium">{l.quoi}</span>
              </div>
              <p className="mt-2 text-sm text-brume">{l.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="fonctionnement" className="mt-10">
        <h2 id="fonctionnement" className="text-2xl font-normal">
          Comment ça marche
        </h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-texte/90">
          <li>
            À chaque ouverture d’une page, notre serveur demande les derniers
            résultats à l’API de l’équipe Data.
          </li>
          <li>
            Si elle répond, la fiche affiche « En direct » et notre base garde
            une copie.
          </li>
          <li>
            Si elle ne répond pas en 3 secondes, la fiche affiche « Cache » :
            les dernières données connues, avec leur date de collecte.
          </li>
        </ol>
        <p className="mt-4 text-sm text-brume">
          Score de durabilité = 40 % évolution + 30 % récurrence + 30 %
          diffusion, calculé par l’équipe Data. Durable à partir de 35/100 :
          seuil validé sur 28 cas passés (79 % de bons classements).
        </p>
      </section>

      <section aria-labelledby="limites" className="mt-10">
        <h2 id="limites" className="text-2xl font-normal">
          Limites connues
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-texte/90">
          <li>
            Hébergement gratuit : après 15 minutes sans visite, le site se met
            en veille. Le premier chargement prend alors environ une minute.
          </li>
          <li>
            Pas de compte utilisateur : les favoris sont gardés dans votre
            navigateur, et « Camille » est un profil de démonstration.
          </li>
          <li>
            « Envoyer » sur une note de piste est simulé : aucun message ne
            part.
          </li>
        </ul>
      </section>

      <section aria-labelledby="credits" className="mt-10">
        <h2 id="credits" className="text-2xl font-normal">
          Crédits photos
        </h2>
        <p className="mt-3 text-texte/80">
          Photos libres de Wikimedia Commons, recadrées :
        </p>
        <ul className="mt-3 space-y-1 text-sm text-texte/80">
          {CREDITS_PHOTOS.map((c) => (
            <li key={c.id}>
              <a href={c.source} className="underline hover:text-texte">
                {c.id.replaceAll('_', ' ')}
              </a>{' '}
              : {c.auteur}, {c.licence}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
