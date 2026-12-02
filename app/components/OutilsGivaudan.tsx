'use client';

import { notifier } from '@/lib/notification';

/**
 * Raccourcis vers les outils du quotidien chez Givaudan (réponse au jury :
 * « est-ce connecté à d'autres outils ? »). Envois SIMULÉS dans le
 * prototype : un message confirme l'action, rien ne quitte le navigateur.
 */
const OUTILS = [
  {
    id: 'salesforce',
    libelle: 'Envoyer à Salesforce',
    court: 'Salesforce',
    titre: 'Envoyé à Salesforce',
    message: (s: string) =>
      `Piste « ${s} » ajoutée à l'opportunité client (simulé).`,
    icone: (
      <path d="M7 18a4 4 0 0 1-.7-7.9A5 5 0 0 1 16 8.5a3.5 3.5 0 1 1 1 6.8V18H7Z" />
    ),
  },
  {
    id: 'catalogue',
    libelle: "Catalogue d'arômes",
    court: 'Catalogue',
    titre: "Catalogue d'arômes",
    message: (s: string) =>
      `Fiche « ${s} » ouverte dans le catalogue (simulé).`,
    icone: (
      <>
        <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z" />
        <path d="M5 17a3 3 0 0 1 3-3h11" />
      </>
    ),
  },
  {
    id: 'achats',
    libelle: 'Partager aux Achats',
    court: 'Achats',
    titre: 'Partagé aux Achats',
    message: (s: string) =>
      `Demande de disponibilité « ${s} » envoyée (simulé).`,
    icone: (
      <>
        <path d="M4 7h16l-1.5 11a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.7L4 7Z" />
        <path d="M9 7a3 3 0 0 1 6 0" />
      </>
    ),
  },
] as const;

export default function OutilsGivaudan({
  sujet,
  compact = false,
}: {
  /** Ce qu'on envoie (nom de la tendance ou de la combinaison) */
  sujet: string;
  compact?: boolean;
}) {
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {OUTILS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() =>
              notifier({ titre: o.titre, detail: o.message(sujet), type: o.id })
            }
            className="inline-flex items-center gap-2 contour rounded-full px-3.5 py-2 text-[13px] text-texte transition-colors hover:bg-white/15 active:scale-[0.97]"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {o.icone}
            </svg>
            {compact ? o.court : o.libelle}
          </button>
        ))}
      </div>
    </div>
  );
}
