'use client';

import { useEffect, useState } from 'react';
import { EVENEMENT, type Notification } from '@/lib/notification';

const DUREE = 4200;

type Affichee = Notification & { cle: number };

/** Pile de notifications en bas à droite, avec barre de temps restant. */
export default function Notifications() {
  const [liste, setListe] = useState<Affichee[]>([]);

  useEffect(() => {
    let cle = 0;
    const recevoir = (e: Event) => {
      const n = (e as CustomEvent<Notification>).detail;
      const c = (cle += 1);
      setListe((l) => [...l.slice(-2), { ...n, cle: c }]);
      setTimeout(() => setListe((l) => l.filter((x) => x.cle !== c)), DUREE);
    };
    window.addEventListener(EVENEMENT, recevoir);
    return () => window.removeEventListener(EVENEMENT, recevoir);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-6 bottom-6 z-[60] flex w-[min(380px,calc(100vw-3rem))] flex-col gap-2"
    >
      {liste.map((n) => (
        <div
          key={n.cle}
          className="pointer-events-auto relative overflow-hidden rounded-2xl p-4 pr-5 verre-fonce toast"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lueur/15 text-lueur">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-[14.5px] font-medium">{n.titre}</p>
              {n.detail && (
                <p className="mt-0.5 text-[13px] leading-snug text-texte/85">
                  {n.detail}
                </p>
              )}
            </div>
          </div>
          <span
            className="toast-temps absolute bottom-0 left-0 h-[2px] bg-lueur/70"
            style={{ animationDuration: `${DUREE}ms` }}
          />
        </div>
      ))}
    </div>
  );
}
