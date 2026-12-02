import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';
import Link from 'next/link';
import Entete from '@/app/components/Entete';
import { getTrends } from '@/lib/trends';
import './globals.css';

// Manrope, servie par Next (téléchargée au build, aucune dépendance npm)
const manrope = Manrope({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Trend Intelligence — Givaudan',
  description:
    'Détecter les tendances durables et trouver le produit Givaudan à proposer.',
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Liste légère pour la palette de recherche (⌘K) ; vide si la base est absente
  const tendances = (await getTrends().catch(() => [])).map((t) => ({
    id: t.id,
    nom: t.nom,
    metier: t.metier,
    score: t.score,
    categories: t.categories,
  }));
  return (
    <html lang="fr" className={manrope.variable}>
      <body className="relative min-h-screen antialiased">
        {/* Bandeau de démo : ce qui est réel ou simulé (PR #44) */}
        <p className="relative z-50 bg-[#050a16] px-4 py-2 text-center text-[12.5px] text-brume">
          Démo : scores et courbes réels (équipe Data), catalogue d&apos;arômes
          simulé, IA pré-calculée.{' '}
          <Link
            href="/a-propos"
            className="text-texte underline underline-offset-4"
          >
            Réel ou simulé ?
          </Link>
        </p>
        <div className="relative">
          <Entete tendances={tendances} />
          {children}
        </div>
        <footer className="mx-auto mt-20 max-w-[1680px] px-6 pb-10 lg:px-12">
          <div className="flex flex-wrap items-start justify-between gap-6 border-t border-white/10 pt-8">
            <div>
              <p className="text-[18px]">Givaudan · Trend Intelligence</p>
              <p className="mt-1 text-[13px] text-texte/55">
                Outil interne de veille tendances
              </p>
            </div>
            <nav
              aria-label="Pied de page"
              className="flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-texte/70"
            >
              {[
                ['/', 'Explorer'],
                ['/suivies', 'Mes tendances'],
                ['/recherche', 'Mes briefs'],
                ['/notifications', 'Notifications'],
                ['/compte', 'Compte'],
                ['/design-system', 'Design system'],
                ['/a-propos', 'À propos'],
              ].map(([href, libelle]) => (
                <Link key={href} href={href} className="hover:text-texte">
                  {libelle}
                </Link>
              ))}
            </nav>
          </div>
          <p className="mt-6 text-[12.5px] text-texte/45">
            Prototype G16 (HETIC × Givaudan AI Challenge 2026) · 35 tendances
            réelles, lues en direct sur l&apos;API de l&apos;équipe Data · globe
            : NASA (domaine public)
          </p>
        </footer>
      </body>
    </html>
  );
}
