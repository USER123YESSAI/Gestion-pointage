export const JOURS_SEMAINE: Record<number, string> = {
  1: 'Lundi',
  2: 'Mardi',
  3: 'Mercredi',
  4: 'Jeudi',
  5: 'Vendredi',
  6: 'Samedi',
  7: 'Dimanche',
};

export const MOIS_FR = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
];

export function formatMoney(amount: number, devise = 'FCFA'): string {
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(amount)} ${devise}`;
}

export function extractGraphQLError(err: unknown): string {
  if (err && typeof err === 'object') {
    const anyErr = err as {
      errors?: Array<{ message?: string }>;
      graphQLErrors?: Array<{ message?: string }>;
      message?: string;
    };
    if (anyErr.errors?.length && anyErr.errors[0].message) {
      return anyErr.errors[0].message;
    }
    if (anyErr.graphQLErrors?.length && anyErr.graphQLErrors[0].message) {
      return anyErr.graphQLErrors[0].message;
    }
    if (anyErr.message) {
      return anyErr.message;
    }
  }
  return 'Une erreur inattendue est survenue.';
}
