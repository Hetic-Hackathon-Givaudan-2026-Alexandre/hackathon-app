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
        <footer className="mx-auto flex max-w-[1680px] flex-wrap gap-x-6 gap-y-2 px-6 py-10 text-sm text-brume lg:px-12">
          <span>
            Prototype G16 (HETIC × Givaudan) · 7 tendances réelles (équipe
            Data), les autres simulées · globe : NASA (domaine public)
          </span>
          <Link href="/a-propos" className="text-texte hover:underline">
            À propos
          </Link>
        </footer>
      </body>
    </html>
  );
}
