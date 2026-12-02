/**
 * Petites notifications (« toasts ») affichées en bas à droite. N'importe
 * quel composant client peut en lancer une avec notifier().
 */
export interface Notification {
  titre: string;
  detail?: string;
  /** Outil visé, pour l'icône : salesforce, catalogue, achats, favori */
  type?: string;
}

export const EVENEMENT = 'trend-notification';

export function notifier(n: Notification) {
  window.dispatchEvent(new CustomEvent<Notification>(EVENEMENT, { detail: n }));
}
