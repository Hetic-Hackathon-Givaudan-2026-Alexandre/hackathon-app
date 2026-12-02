'use client';

import { useState } from 'react';
import { useSuivies } from '@/lib/suivi';

const PERIMETRES = ['Taste & Wellbeing', 'Fragrance & Beauty'];
const CANAUX = ['Teams', 'Outlook', 'Aucun'];

/** D'où viennent les données, et ce qui est simulé. */
const SOURCES: [string, string, string][] = [
  [
    'Google Trends (France), Google News, Wikipedia',
    'Via l’API de l’équipe Data',
    'En direct',
  ],
  ['Catalogue d’arômes', 'Références et délais', 'Simulé'],
  ['Achats', 'Prix et disponibilité matière', 'Simulé'],
  ['Salesforce', 'Briefs et envoi aux commerciaux', 'Simulé'],
];

function Ligne({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <span className="text-[14.5px] text-texte/70">{libelle}</span>
      <span className="text-right text-[15px]">{valeur}</span>
    </div>
  );
}

/** Mon compte : profil de démonstration (aucun compte réel). */
export default function MonCompte() {
  const { ids } = useSuivies();
  const [canal, setCanal] = useState('Teams');
  const [perimetre, setPerimetre] = useState(PERIMETRES);
  return (
    <>
      <div className="flex items-center gap-5">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-[rgb(40_44_50/0.9)] text-[22px] font-medium ring-1 ring-white/15">
          CM
        </span>
        <div>
          <h1 className="text-[30px] leading-tight font-medium tracking-[-0.03em]">
            Camille Martin
          </h1>
          <p className="text-[14.5px] text-texte/65">
            Cheffe de produit marketing · Taste & Wellbeing (profil de démo)
          </p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-[14px] text-texte/60">Profil</h2>
        <div className="mt-3 divide-y divide-white/10 rounded-2xl verre-fonce">
          <Ligne libelle="Tendances suivies" valeur={String(ids.length)} />
          <Ligne libelle="Région" valeur="Europe" />
          <Ligne libelle="Langue" valeur="Français" />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-[14px] text-texte/60">Mon périmètre</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {PERIMETRES.map((m) => {
            const on = perimetre.includes(m);
            return (
              <button
                key={m}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  setPerimetre(
                    on ? perimetre.filter((x) => x !== m) : [...perimetre, m],
                  )
                }
                className={`rounded-full px-4 py-2 text-[14px] ring-1 ${on ? 'bg-white text-espace ring-white' : 'text-texte/80 ring-white/15 hover:bg-white/10'}`}
              >
                {m}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-[14px] text-texte/60">Alertes</h2>
        <div className="mt-3 divide-y divide-white/10 rounded-2xl verre-fonce">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <span className="text-[14.5px] text-texte/70">Résumé du lundi</span>
            <div className="flex rounded-full bg-white/[0.06] p-1">
              {CANAUX.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={canal === c}
                  onClick={() => setCanal(c)}
                  className={`rounded-full px-3 py-1 text-[13.5px] ${canal === c ? 'bg-white text-espace' : 'text-texte/70'}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <Ligne
            libelle="Alerte immédiate"
            valeur="Tendance suivie qui chute, nouveau brief"
          />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-[14px] text-texte/60">Sources et connexions</h2>
        <div className="mt-3 divide-y divide-white/10 rounded-2xl verre-fonce">
          {SOURCES.map(([nom, detail, etat]) => (
            <div key={nom} className="flex items-center gap-4 px-5 py-4">
              <span className="min-w-0 flex-1">
                <span className="block text-[15px]">{nom}</span>
                <span className="block text-[13px] text-texte/60">
                  {detail}
                </span>
              </span>
              <span
                className={`shrink-0 text-[13px] ${etat === 'Simulé' ? 'text-texte/50' : 'text-lueur'}`}
              >
                {etat}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[12.5px] text-texte/45">
          Aucune donnée personnelle collectée.
        </p>
      </section>
    </>
  );
}
