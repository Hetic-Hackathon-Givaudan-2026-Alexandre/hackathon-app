'use client';

import { useEffect, useState } from 'react';

interface Analyse {
  recommandation: string;
  explication: string;
  modele: string;
}

/**
 * Phrase qui explique le score. On affiche la dernière explication enregistrée
 * en base ; sinon on la demande à l'IA (POST /api/trends/{id}/analyse).
 * L'IA ne change jamais le score.
 */
export default function Explication({
  trendId,
  initiale = null,
}: {
  trendId: string;
  initiale?: Analyse | null;
}) {
  const [analyse, setAnalyse] = useState<Analyse | null>(initiale);
  const [erreur, setErreur] = useState(false);
  const [tout, setTout] = useState(false);

  useEffect(() => {
    if (initiale) return;
    let annule = false;
    fetch(`/api/trends/${trendId}/analyse`, { method: 'POST' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((a: Analyse) => !annule && setAnalyse(a))
      .catch(() => !annule && setErreur(true));
    return () => {
      annule = true;
    };
  }, [trendId, initiale]);

  if (erreur) {
    return (
      <p role="alert" className="text-sm text-alerte">
        L&apos;explication n&apos;a pas pu être générée. Rechargez la page pour
        réessayer.
      </p>
    );
  }
  if (!analyse) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-brume">
        <span className="h-2 w-2 animate-pulse rounded-full bg-lueur" />
        L&apos;IA rédige l&apos;explication du score…
      </p>
    );
  }
  const parIa = analyse.modele !== 'texte calculé';
  return (
    <div aria-live="polite">
      {/* Trois lignes par défaut : l'essentiel, le reste sur demande */}
      <p className={`text-texte/90 ${tout ? '' : 'line-clamp-3'}`}>
        {analyse.explication}
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[13px] text-brume">
        <button
          type="button"
          onClick={() => setTout((t) => !t)}
          className="text-lueur hover:underline"
        >
          {tout ? 'Réduire' : 'Lire tout'}
        </button>
        <span title={parIa ? analyse.modele : 'IA indisponible'}>
          {parIa ? '✦ IA' : 'Texte calculé'} · {analyse.recommandation}
        </span>
      </p>
    </div>
  );
}
