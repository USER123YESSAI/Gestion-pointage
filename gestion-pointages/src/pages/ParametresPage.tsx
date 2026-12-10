import { useState, type FormEvent } from 'react';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Save } from 'lucide-react';
import type { Parametre } from '../types/graphql';
import { useToast } from '../context/ToastContext';
import { extractGraphQLError } from '../lib/format';

const GET_PARAMETRE = gql`
  query GetParametre {
    parametre {
      id
      nom_etablissement
      tolerance_avant_minutes
      tolerance_apres_minutes
      taux_horaire_defaut
      annee_academique_active
      devise
      alertes_actives
    }
  }
`;

const UPDATE_PARAMETRE = gql`
  mutation UpdateParametre($input: UpdateParametreInput!) {
    updateParametre(input: $input) {
      id
      nom_etablissement
      tolerance_avant_minutes
      tolerance_apres_minutes
      taux_horaire_defaut
      annee_academique_active
      devise
      alertes_actives
    }
  }
`;

export function ParametresPage() {
  const { notify } = useToast();
  const { data, loading } = useQuery<{ parametre: Parametre }>(GET_PARAMETRE);
  const [updateParametre, { loading: saving }] = useMutation(UPDATE_PARAMETRE);

  const [draft, setDraft] = useState<Omit<Parametre, 'id'> | null>(null);

  const form: Omit<Parametre, 'id'> = draft ?? data?.parametre ?? {
    nom_etablissement: '',
    tolerance_avant_minutes: 30,
    tolerance_apres_minutes: 30,
    taux_horaire_defaut: 15000,
    annee_academique_active: '2026-2027',
    devise: 'FCFA',
    alertes_actives: true,
  };

  const setForm = (next: Omit<Parametre, 'id'>) => setDraft(next);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!data?.parametre?.id) return;
    try {
      await updateParametre({
        variables: {
          input: {
            id: data.parametre.id,
            nom_etablissement: form.nom_etablissement,
            tolerance_avant_minutes: Number(form.tolerance_avant_minutes),
            tolerance_apres_minutes: Number(form.tolerance_apres_minutes),
            taux_horaire_defaut: Number(form.taux_horaire_defaut),
            annee_academique_active: form.annee_academique_active,
            devise: form.devise,
            alertes_actives: form.alertes_actives,
          },
        },
      });
      notify('Paramètres enregistrés avec succès', 'success');
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  if (loading && !data) return <div className="text-slate-500">Chargement...</div>;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#082552]">Paramétrage global</h1>
        <p className="text-sm text-slate-500">
          Règles de tolérance de pointage, taux horaire par défaut et alertes
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nom de l’établissement</label>
          <input
            type="text"
            required
            value={form.nom_etablissement}
            onChange={(e) => setForm({ ...form, nom_etablissement: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tolérance avant début (minutes)
            </label>
            <input
              type="number"
              min={0}
              max={120}
              required
              value={form.tolerance_avant_minutes}
              onChange={(e) => setForm({ ...form, tolerance_avant_minutes: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tolérance après début (minutes)
            </label>
            <input
              type="number"
              min={0}
              max={120}
              required
              value={form.tolerance_apres_minutes}
              onChange={(e) => setForm({ ...form, tolerance_apres_minutes: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Taux horaire défaut</label>
            <input
              type="number"
              min={0}
              required
              value={form.taux_horaire_defaut}
              onChange={(e) => setForm({ ...form, taux_horaire_defaut: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Devise</label>
            <input
              type="text"
              required
              value={form.devise}
              onChange={(e) => setForm({ ...form, devise: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Année académique</label>
            <input
              type="text"
              required
              value={form.annee_academique_active}
              onChange={(e) => setForm({ ...form, annee_academique_active: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={form.alertes_actives}
            onChange={(e) => setForm({ ...form, alertes_actives: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-[#0066b3]"
          />
          <span className="text-sm font-medium text-slate-700">
            Activer les alertes automatiques (retards, absences, tentatives hors plage)
          </span>
        </label>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#082552] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d336e] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
