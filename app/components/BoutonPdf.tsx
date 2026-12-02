'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconeFleche } from '@/app/components/icones';
import { useAvis } from '@/lib/avis';
import { type DonneesFiche, ficheTendancePdf } from '@/lib/fiche-pdf';
import { notifier } from '@/lib/notification';
import { photo } from '@/lib/photos';

/**
 * « Générer et envoyer la fiche » : fabrique la fiche PDF dans le navigateur
 * (lib/fiche-pdf.ts, sans dépendance), l'affiche, puis permet de la
 * télécharger ou de l'envoyer (envoi simulé).
 */
export default function BoutonPdf({
  donnees,
}: {
  donnees: Omit<DonneesFiche, 'photo' | 'monAvis'>;
}) {
  const { avis } = useAvis();
  const [url, setUrl] = useState<string | null>(null);
  const [encours, setEncours] = useState(false);
  const [dest, setDest] = useState('');
  const nomFichier = `fiche-${donnees.trend.id}.pdf`;

  // Libère le fichier en mémoire à la fermeture
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  useEffect(() => {
    if (!url) return;
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && setUrl(null);
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [url]);

  async function generer() {
    setEncours(true);
    let image: Uint8Array | null = null;
    const src = photo(donnees.trend.id);
    if (src) {
      try {
        image = new Uint8Array(await (await fetch(src)).arrayBuffer());
      } catch {
        image = null; // la fiche sort sans photo
      }
    }
    const mien = avis[donnees.trend.id];
    const octets = ficheTendancePdf({
      ...donnees,
      photo: image,
      monAvis: mien ? { conseil: mien.conseil, note: mien.note } : null,
    });
    const blob = new Blob([octets as BlobPart], { type: 'application/pdf' });
    setUrl(URL.createObjectURL(blob));
    setEncours(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={generer}
        disabled={encours}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-[15px] font-medium text-espace shadow-[0_10px_30px_-10px_rgb(255_255_255/0.6)] transition-transform hover:scale-[1.02] disabled:opacity-70"
      >
        {encours ? 'Génération…' : 'Générer et envoyer la fiche (PDF)'}
        <IconeFleche className="h-4 w-4" />
      </button>

      {url &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-espace/80 p-3 backdrop-blur-sm fondu sm:p-8"
            onMouseDown={(e) => e.target === e.currentTarget && setUrl(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Fiche ${donnees.trend.nom} en PDF`}
              className="verre flex h-full max-h-[920px] w-full max-w-[1100px] flex-col overflow-hidden palette lg:flex-row"
            >
              <iframe
                src={url}
                title={`Aperçu de la fiche ${donnees.trend.nom}`}
                className="min-h-[300px] flex-1 bg-white"
              />
              <div className="flex w-full shrink-0 flex-col gap-4 p-6 lg:w-[340px]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[13px] text-brume">Fiche prête</p>
                    <p className="mt-1 text-[22px] leading-tight font-medium">
                      {donnees.trend.nom}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUrl(null)}
                    aria-label="Fermer"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[20px] hover:bg-white/10"
                  >
                    ×
                  </button>
                </div>
                <a
                  href={url}
                  download={nomFichier}
                  className="contour rounded-full px-5 py-3 text-center text-[15px] transition-colors hover:bg-white/10"
                >
                  Télécharger le PDF
                </a>
                <form
                  className="tuile flex flex-col gap-3 p-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    notifier({
                      titre: 'Fiche envoyée',
                      detail: `${nomFichier} envoyée à ${dest || 'l’équipe'} (simulé).`,
                    });
                    setUrl(null);
                  }}
                >
                  <label htmlFor="dest-pdf" className="text-[14px]">
                    Envoyer à
                  </label>
                  <input
                    id="dest-pdf"
                    type="email"
                    value={dest}
                    onChange={(e) => setDest(e.target.value)}
                    placeholder="prenom.nom@client.com"
                    className="rounded-full bg-white/[0.06] px-4 py-2.5 text-[15px] ring-1 ring-white/15 outline-none placeholder:text-brume focus:ring-lueur/60"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-white px-5 py-3 text-[15px] font-medium text-espace"
                  >
                    Envoyer la fiche
                  </button>
                  <p className="text-[12.5px] text-brume">
                    Envoi simulé dans le prototype.
                  </p>
                </form>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
