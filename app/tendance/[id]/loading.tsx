/** Pendant que le serveur interroge l'API Data (3 s au plus) et la base. */
export default function Chargement() {
  return (
    <main className="mx-auto max-w-7xl px-4 pt-28 pb-10 sm:px-6">
      <p role="status" className="flex items-center gap-3 text-lg text-brume">
        <span className="h-3 w-3 animate-pulse rounded-full bg-lueur shadow-[0_0_12px_var(--color-lueur)]" />
        Récupération des derniers résultats de l’équipe Data…
      </p>
      <div className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="verre h-96 animate-pulse" />
        <div className="verre h-64 animate-pulse" />
      </div>
    </main>
  );
}
