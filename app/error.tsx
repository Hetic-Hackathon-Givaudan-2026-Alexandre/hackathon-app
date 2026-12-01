'use client';

import Link from 'next/link';

/** Erreur inattendue sur une page : on le dit, et on propose de réessayer. */
export default function Erreur({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-7xl px-4 pt-32 pb-20 sm:px-6">
      <h1 className="text-4xl font-normal">Cette page n’a pas pu s’afficher</h1>
      <p className="mt-3 max-w-xl text-brume">
        Le serveur se réveille peut-être (hébergement gratuit, environ une
        minute), ou la base de données ne répond pas.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-white px-6 py-3 font-medium text-espace hover:bg-white/90"
        >
          Réessayer
        </button>
        <Link
          href="/"
          className="rounded-full border border-bord px-6 py-3 hover:bg-white/10"
        >
          Revenir au fil du jour
        </Link>
      </div>
    </main>
  );
}
