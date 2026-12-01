'use client';

import { useState } from 'react';
import { type Conseil, CONSEILS, useAvis } from '@/lib/avis';
import { notifier } from '@/lib/notification';

const ORDRE: Conseil[] = ['investir', 'attendre', 'non'];

const TON: Record<Conseil, string> = {
  investir: 'bg-[#3f8cff] text-white ring-[#3f8cff]',
  attendre: 'bg-white text-espace ring-white',
  non: 'bg-alerte/90 text-white ring-alerte',
};

/**
 * « Et moi, j'investirais ? » : l'opinion de la personne, en un clic,
 * avec une note facultative. Version `compacte` pour les cartes et les tuiles.
 */
export default function MonAvis({
  trendId,
  nom,
  compacte = false,
}: {
  trendId: string;
  nom: string;
  compacte?: boolean;
}) {
  const { avis, donner, noter } = useAvis();
  const mien = avis[trendId];
  const [note, setNote] = useState(mien?.note ?? '');

  const boutons = (
    <div
      role="group"
      aria-label={`Mon avis sur ${nom}`}
      className={compacte ? 'flex flex-wrap gap-1.5' : 'grid grid-cols-3 gap-2'}
    >
      {ORDRE.map((c) => {
        const actif = mien?.conseil === c;
        return (
          <button
            key={c}
            type="button"
            aria-pressed={actif}
            onClick={() => donner(trendId, c)}
            className={`rounded-full px-3 py-1.5 text-[13px] whitespace-nowrap ring-1 transition-colors ${
              actif ? TON[c] : 'text-texte/90 ring-white/20 hover:bg-white/10'
            } ${compacte ? '' : 'py-2.5 text-[14px]'}`}
          >
            {CONSEILS[c].court}
          </button>
        );
      })}
    </div>
  );

  if (compacte) return boutons;

  return (
    <div>
      <p className="text-[15px]">
        {mien ? (
          <>
            <span className="text-lueur">{CONSEILS[mien.conseil].libelle}</span>
            <span className="text-brume">
              {' '}
              · le {new Date(mien.date).toLocaleDateString('fr-FR')}
            </span>
          </>
        ) : (
          <span className="text-brume">Et vous, vous conseilleriez ?</span>
        )}
      </p>
      <div className="mt-3">{boutons}</div>
      {mien && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            noter(trendId, note.trim());
            notifier({
              titre: 'Avis partagé',
              detail: `Votre avis sur ${nom} est envoyé à l’équipe (simulé).`,
            });
          }}
        >
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Pourquoi ? (une phrase, facultatif)"
            aria-label="Pourquoi ce conseil"
            className="min-w-0 flex-1 rounded-full bg-white/[0.06] px-4 py-2 text-[14px] ring-1 ring-white/15 outline-none placeholder:text-brume focus:ring-lueur/60"
          />
          <button
            type="submit"
            className="rounded-full bg-white px-4 py-2 text-[14px] text-espace"
          >
            Partager
          </button>
        </form>
      )}
    </div>
  );
}
