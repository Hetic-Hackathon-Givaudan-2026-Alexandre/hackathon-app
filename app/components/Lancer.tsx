'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Fleche } from '@/app/components/Decision';
import Illustration from '@/app/components/Illustration';
import { BRIEFS, briefDeLaDemande, correspond } from '@/lib/briefs';
import type { Combinaison } from '@/lib/combinaisons';
import {
  dateCourte,
  DELAIS,
  enregistrerLancement,
  EQUIPES,
  nomsEquipes,
  useLancements,
} from '@/lib/lancements';
import { decision } from '@/lib/lecture';
import { nomCourt, type Trend } from '@/lib/modele';

/**
 * Lancer une tendance avec les équipes (Commercial, Création, Achats) :
 * un seul écran, l'essentiel. Envoi simulé, gardé dans le navigateur.
 */
function FenetreLancer({
  trend,
  recommandation,
  message: messageInitial,
  fermer,
  cle = trend.id,
  sujet,
  sous,
  briefInitial,
}: {
  trend: Trend;
  recommandation?: string | null;
  message?: string;
  fermer: () => void;
  cle?: string;
  sujet?: string;
  sous?: string;
  briefInitial?: string;
}) {
  const lancements = useLancements();
  const l = decision(trend, recommandation);
  const deja = lancements[cle];
  const briefs = BRIEFS.filter(
    (b) => b.statut !== 'Répondu' || b.id === briefInitial,
  )
    .map((b) => ({ ...b, ok: correspond(trend, b) }))
    .sort((a, b) => Number(b.ok) - Number(a.ok));
  const [fait, setFait] = useState(false);
  const [pour, setPour] = useState(
    briefInitial ?? deja?.brief ?? (briefs[0]?.ok ? briefs[0].id : ''),
  );
  const [equipes, setEquipes] = useState<string[]>(
    deja?.equipes ??
      (l.opportunite === 'favorable'
        ? ['commercial', 'creation', 'achats']
        : ['creation', 'achats']),
  );
  const [delai, setDelai] = useState(
    deja?.delai ?? (l.opportunite === 'favorable' ? 'semaine' : 'mois'),
  );
  const [message, setMessage] = useState(
    deja?.message ?? messageInitial ?? l.raison,
  );
  const brief = briefs.find((x) => x.id === pour);
  const basculer = (id: string) =>
    setEquipes((x) =>
      x.includes(id) ? x.filter((y) => y !== id) : [...x, id],
    );
  const envoyer = () => {
    enregistrerLancement(cle, {
      date: new Date().toISOString(),
      equipes,
      brief: pour,
      client: brief ? brief.client : '',
      message,
      delai,
    });
    setFait(true);
  };

  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === 'Escape' && fermer();
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [fermer]);

  const etiquette = (x: string) => (
    <p className="text-[13px] text-texte/55">{x}</p>
  );

  const corps = fait ? (
    <div className="py-4 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#5b9bff] text-[24px] text-white shadow-[0_0_40px_rgb(91_155_255/0.6)]">
        ✓
      </span>
      <p className="mt-4 text-[22px] leading-tight">Envoyé (simulé)</p>
      <p className="mt-1.5 text-[14.5px] text-texte/65">
        {nomsEquipes(equipes)} ·{' '}
        {DELAIS.find((x) => x[0] === delai)?.[1].toLowerCase()}
      </p>
      <p className="mt-1 text-[13px] text-texte/45">
        {brief ? `Pour ${brief.client}` : 'Proposition spontanée'}
      </p>
    </div>
  ) : (
    <div className="space-y-6">
      <div>
        {etiquette('Pour')}
        <div className="relative mt-2">
          <select
            value={pour}
            onChange={(e) => setPour(e.target.value)}
            aria-label="Client"
            className="w-full appearance-none rounded-2xl bg-white/[0.06] px-4 py-3.5 pr-10 text-[15px] ring-1 ring-white/15 outline-none focus:ring-[#5b9bff]"
          >
            {briefs.map((x) => (
              <option key={x.id} value={x.id}>
                {x.client}
                {x.ok ? ' · correspond' : ''}
              </option>
            ))}
            <option value="">Proposition spontanée</option>
          </select>
          <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-texte/50">
            ▾
          </span>
        </div>
        <p className="mt-2 truncate px-1 text-[13px] text-texte/55">
          {brief
            ? `« ${brief.demande} »`
            : 'Le commercial du compte choisit le bon client.'}
        </p>
      </div>
      <div>
        {etiquette('Équipes')}
        <div className="mt-2 grid grid-cols-3 gap-2">
          {EQUIPES.map((e) => {
            const on = equipes.includes(e.id);
            return (
              <button
                key={e.id}
                type="button"
                aria-pressed={on}
                onClick={() => basculer(e.id)}
                className={`rounded-2xl px-3 py-3 text-left ring-1 transition-colors ${on ? 'bg-[#3f8cff]/[0.14] ring-[#5b9bff]' : 'ring-white/10 hover:bg-white/[0.05]'}`}
              >
                <span className="flex items-center justify-between text-[15px]">
                  {e.nom}
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-md text-[12px] ring-1 ${on ? 'bg-[#5b9bff] text-white ring-[#5b9bff]' : 'ring-white/30'}`}
                  >
                    {on ? '✓' : ''}
                  </span>
                </span>
                <span className="mt-1 block text-[12px] leading-snug text-texte/55">
                  {e.tache}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div>
        {etiquette('Échéance')}
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-full bg-white/[0.06] p-1">
          {DELAIS.map(([id, libelle]) => (
            <button
              key={id}
              type="button"
              aria-pressed={delai === id}
              onClick={() => setDelai(id)}
              className={`rounded-full py-2.5 text-[13.5px] ${delai === id ? 'ti-seg-on' : 'text-texte/75 hover:text-texte'}`}
            >
              {libelle}
            </button>
          ))}
        </div>
      </div>
      <div>
        {etiquette('Message')}
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          aria-label="Message aux équipes"
          className="mt-2 w-full resize-none rounded-2xl bg-white/[0.06] px-4 py-3 text-[14.5px] leading-snug ring-1 ring-white/15 outline-none focus:ring-[#5b9bff]"
        />
        <p className="mt-2 px-1 text-[12.5px] text-texte/50">
          Fiche PDF jointe · fiche-{trend.id}.pdf · envoi simulé
        </p>
      </div>
    </div>
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-espace/75 p-3 backdrop-blur-sm fondu sm:items-center sm:p-8"
      onMouseDown={(e) => e.target === e.currentTarget && fermer()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Lancer ${sujet ?? nomCourt(trend)}`}
        className="verre flex max-h-full w-full max-w-[520px] flex-col overflow-hidden p-0!"
      >
        <div className="flex items-center gap-3 px-6 pt-6">
          <Illustration id={trend.id} nom={trend.nom} className="h-11 w-11" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] text-texte/55">
              {sous ?? 'Lancer avec les équipes'}
            </p>
            <p className="truncate text-[19px] leading-tight">
              {sujet ?? nomCourt(trend)}
            </p>
          </div>
          <button
            type="button"
            onClick={fermer}
            aria-label="Fermer"
            className="grid h-9 w-9 place-items-center rounded-full text-[18px] text-texte/70 hover:bg-white/10"
          >
            ×
          </button>
        </div>
        <div className="defile min-h-0 flex-1 overflow-y-auto px-6 pt-6 pb-2">
          {corps}
        </div>
        <div className="flex items-center gap-3 px-6 py-5">
          {fait ? (
            <>
              <Link
                href="/suivies"
                onClick={fermer}
                className="ds-btn ds-btn-ghost"
              >
                Voir le suivi
              </Link>
              <button
                type="button"
                onClick={fermer}
                className="ds-btn ds-btn-blanc ml-auto"
              >
                Terminer
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={fermer}
                className="rounded-full px-4 py-2.5 text-[14.5px] text-texte/70 hover:bg-white/10"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={equipes.length === 0}
                onClick={envoyer}
                className="ds-btn ds-btn-primaire group ml-auto"
              >
                {equipes.length
                  ? `Envoyer à ${equipes.length} équipe${equipes.length > 1 ? 's' : ''}`
                  : 'Choisissez une équipe'}
                <Fleche />
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Statut et bouton de lancement (cartes de Mes tendances). */
export function StatutLancement({
  trend,
  recommandation,
}: {
  trend: Trend;
  recommandation?: string | null;
}) {
  const lancement = useLancements()[trend.id];
  const [ouvert, setOuvert] = useState(false);
  const l = decision(trend, recommandation);
  return (
    <>
      {lancement ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-lueur/10 px-4 py-3 ring-1 ring-lueur/30">
          <span className="text-[15px]">
            ✓ Lancée le {dateCourte(lancement.date)}
          </span>
          <span className="text-[13px] text-texte/60">
            {nomsEquipes(lancement.equipes)}
          </span>
          <button
            type="button"
            onClick={() => setOuvert(true)}
            className="ml-auto text-[13px] underline-offset-4 hover:underline"
          >
            Modifier
          </button>
        </div>
      ) : l.opportunite === 'passee' ? (
        <p className="text-[14px] text-texte/70">
          Rien à lancer : elle reste dans votre veille.
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="group flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-[15px] font-medium text-espace transition-transform hover:scale-[1.01]"
        >
          {l.opportunite === 'favorable'
            ? 'Lancer avec les équipes'
            : 'Préparer sans engager de budget'}
          <Fleche />
        </button>
      )}
      {ouvert && (
        <FenetreLancer
          trend={trend}
          recommandation={recommandation}
          fermer={() => setOuvert(false)}
        />
      )}
    </>
  );
}

/** Barre d'action collée en bas de la fiche, sur tous les onglets. */
export function BarreAction({
  trend,
  recommandation,
  message,
}: {
  trend: Trend;
  recommandation?: string | null;
  message?: string;
}) {
  const lancement = useLancements()[trend.id];
  const [ouvert, setOuvert] = useState(false);
  const l = decision(trend, recommandation);
  const passee = l.opportunite === 'passee';
  return (
    <div className="ti-barre">
      <div className="flex items-center gap-3">
        <div className="ti-info min-w-0 flex-1">
          {lancement ? (
            <>
              <p className="text-[15px] text-lueur">
                ✓ Lancée le {dateCourte(lancement.date)}
              </p>
              <p className="truncate text-[12.5px] text-texte/60">
                {lancement.client ? `${lancement.client} · ` : ''}
                {nomsEquipes(lancement.equipes)}
              </p>
            </>
          ) : (
            <>
              <p className="truncate text-[15px]">
                {passee
                  ? 'Pas de lancement conseillé'
                  : l.opportunite === 'favorable'
                    ? 'Prête à lancer'
                    : 'À préparer sans budget'}
              </p>
              <p className="truncate text-[12.5px] text-texte/60">
                {passee
                  ? 'Elle reste dans votre veille'
                  : 'Commercial, Création, Achats en un envoi'}
              </p>
            </>
          )}
        </div>
        {!passee || lancement ? (
          <button
            type="button"
            onClick={() => setOuvert(true)}
            className={
              lancement
                ? 'shrink-0 rounded-full px-5 py-3 text-[14.5px] ring-1 ring-white/25 hover:bg-white/10'
                : 'ti-cta group flex shrink-0 items-center gap-2 rounded-full px-6 py-3 text-[15px] font-medium'
            }
          >
            {lancement
              ? 'Modifier l’envoi'
              : l.opportunite === 'favorable'
                ? 'Lancer avec les équipes'
                : 'Préparer'}
            {!lancement && <Fleche />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOuvert(true)}
            className="shrink-0 rounded-full px-5 py-3 text-[14.5px] text-texte/70 ring-1 ring-white/15 hover:bg-white/10"
          >
            Lancer quand même
          </button>
        )}
      </div>
      {ouvert && (
        <FenetreLancer
          trend={trend}
          recommandation={recommandation}
          message={message}
          fermer={() => setOuvert(false)}
        />
      )}
    </div>
  );
}

/** Lancer un accord depuis l'onglet Accords. */
export function LancerAccord({
  trend,
  combo,
}: {
  trend: Trend;
  combo: Combinaison;
}) {
  const cle = `accord:${trend.id}:${combo.partenaire.id}`;
  const lancement = useLancements()[cle];
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      {lancement ? (
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="rounded-full bg-lueur/15 px-3.5 py-2 text-[13px] text-lueur ring-1 ring-lueur/40"
        >
          ✓ Lancé le {dateCourte(lancement.date)}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="ti-cta group inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-medium"
        >
          Lancer cet accord
          <Fleche className="h-3.5 w-3.5" />
        </button>
      )}
      {ouvert && (
        <FenetreLancer
          trend={trend}
          cle={cle}
          sujet={combo.concept}
          sous={`Accord ${nomCourt(trend)} × ${combo.partenaire.nom}`}
          message={`Proposer ${combo.concept.charAt(0).toLowerCase()}${combo.concept.slice(1)} : ${combo.innovation}.`}
          fermer={() => setOuvert(false)}
        />
      )}
    </>
  );
}

/** « Proposer » une tendance en réponse à un brief (page Mes briefs). */
export function BoutonProposer({
  trend,
  q,
  principal = false,
  recommandation,
}: {
  trend: Trend;
  q?: string;
  principal?: boolean;
  recommandation?: string | null;
}) {
  const brief = briefDeLaDemande(q);
  const lancement = useLancements()[trend.id];
  const deja = lancement && (!brief || lancement.brief === brief.id);
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      {deja ? (
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="ds-btn ds-btn-ghost w-full justify-center"
        >
          ✓ Proposée le {dateCourte(lancement.date)}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className={`ds-btn ${principal ? 'ds-btn-primaire' : 'ds-btn-ghost'} group w-full justify-center`}
        >
          {principal
            ? brief
              ? `Proposer à ${brief.client}`
              : 'Lancer avec les équipes'
            : 'Proposer'}
          <Fleche />
        </button>
      )}
      {ouvert && (
        <FenetreLancer
          trend={trend}
          recommandation={recommandation}
          briefInitial={brief?.id}
          fermer={() => setOuvert(false)}
        />
      )}
    </>
  );
}
