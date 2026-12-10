import { useState, type FormEvent } from 'react';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Plus, Trash2, RotateCcw, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Affectation, Classe, Cours, Professeur } from '../types/graphql';
import { JOURS_SEMAINE, extractGraphQLError } from '../lib/format';
import { ConfirmModal } from '../components/ConfirmModal';

const GET_AFFECTATIONS = gql`
  query GetAffectations($professeur_id: ID, $trashed: Trashed) {
    affectations(first: 100, professeur_id: $professeur_id, trashed: $trashed) {
      data {
        id
        professeur_id
        cours_id
        classe_id
        jour_semaine
        date_seance
        heure_debut
        heure_fin
        salle
        annee_academique
        actif
        deleted_at
        professeur { id prenom nom matricule }
        cours { id code intitule }
        classe { id nom }
      }
    }
    professeurs(first: 100) {
      data { id prenom nom matricule }
    }
    coursListe(first: 100) {
      data { id code intitule }
    }
    classes(first: 100) {
      data { id nom }
    }
  }
`;

const CREATE_AFFECTATION = gql`
  mutation CreateAffectation($input: CreateAffectationInput!) {
    createAffectation(input: $input) { id }
  }
`;

const DELETE_AFFECTATION = gql`
  mutation DeleteAffectation($id: ID!) {
    deleteAffectation(id: $id) { id }
  }
`;

const RESTORE_AFFECTATION = gql`
  mutation RestoreAffectation($id: ID!) {
    restoreAffectation(id: $id) { id }
  }
`;

export function AffectationsPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const isProf = user?.role === 'PROFESSEUR';

  const [showTrashed, setShowTrashed] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Affectation | null>(null);

  const [form, setForm] = useState({
    professeur_id: '',
    cours_id: '',
    classe_id: '',
    jour_semaine: '1',
    heure_debut: '08:00',
    heure_fin: '10:00',
    salle: 'Salle A-101',
    annee_academique: '2026-2027',
  });

  const { data, loading, refetch } = useQuery<{
    affectations: { data: Affectation[] };
    professeurs: { data: Professeur[] };
    coursListe: { data: Cours[] };
    classes: { data: Classe[] };
  }>(GET_AFFECTATIONS, {
    variables: {
      professeur_id: isProf ? user?.professeur_id : undefined,
      trashed: showTrashed ? 'ONLY' : 'WITHOUT',
    },
  });

  const [createAffectation, { loading: creating }] = useMutation(CREATE_AFFECTATION);
  const [deleteAffectation, { loading: deleting }] = useMutation(DELETE_AFFECTATION);
  const [restoreAffectation] = useMutation(RESTORE_AFFECTATION);

  const affectations = data?.affectations.data ?? [];
  const profs = data?.professeurs.data ?? [];
  const cours = data?.coursListe.data ?? [];
  const classes = data?.classes.data ?? [];

  const openCreate = () => {
    setForm({
      professeur_id: profs[0]?.id ?? '',
      cours_id: cours[0]?.id ?? '',
      classe_id: classes[0]?.id ?? '',
      jour_semaine: String(new Date().getDay() || 7),
      heure_debut: '08:00',
      heure_fin: '10:00',
      salle: 'Salle A-101',
      annee_academique: '2026-2027',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createAffectation({
        variables: {
          input: {
            professeur_id: form.professeur_id,
            cours_id: form.cours_id,
            classe_id: form.classe_id,
            jour_semaine: Number(form.jour_semaine),
            heure_debut: form.heure_debut,
            heure_fin: form.heure_fin,
            salle: form.salle || null,
            annee_academique: form.annee_academique,
          },
        },
      });
      notify('Affectation créée avec succès', 'success');
      setModalOpen(false);
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteAffectation({ variables: { id: toDelete.id } });
      notify('Affectation archivée', 'success');
      setToDelete(null);
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await restoreAffectation({ variables: { id } });
      notify('Affectation restaurée', 'success');
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#082552]">Planification & Affectations</h1>
          <p className="text-sm text-slate-500">
            Association Professeur ↔ Cours ↔ Classe et créneaux horaires
          </p>
        </div>
        {!isProf && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowTrashed(!showTrashed)}
              className={`rounded-xl border px-3.5 py-2 text-sm font-medium ${
                showTrashed ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-white border-slate-300 text-slate-700'
              }`}
            >
              {showTrashed ? 'Liste active' : 'Archives'}
            </button>
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-[#082552] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d336e]"
            >
              <Plus className="h-4 w-4" />
              <span>Nouvelle affectation</span>
            </button>
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Jour / Horaire</th>
              <th className="px-4 py-3 font-semibold">Cours</th>
              <th className="px-4 py-3 font-semibold">Professeur</th>
              <th className="px-4 py-3 font-semibold">Classe</th>
              <th className="px-4 py-3 font-semibold">Salle</th>
              {!isProf && <th className="px-4 py-3 text-right font-semibold">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !affectations.length ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Chargement...</td></tr>
            ) : affectations.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Aucune affectation trouvée.</td></tr>
            ) : (
              affectations.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-semibold text-[#082552]">
                      {a.date_seance ?? (a.jour_semaine ? JOURS_SEMAINE[a.jour_semaine] : '—')}
                    </div>
                    <div className="text-xs text-[#0066b3] font-medium">{a.heure_debut} – {a.heure_fin}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#082552]">{a.cours.intitule}</div>
                    <div className="text-xs text-slate-500">{a.cours.code}</div>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {a.professeur.prenom} {a.professeur.nom}
                  </td>
                  <td className="px-4 py-3">{a.classe.nom}</td>
                  <td className="px-4 py-3 text-slate-500">{a.salle || '—'}</td>
                  {!isProf && (
                    <td className="px-4 py-3 text-right">
                      {!showTrashed ? (
                        <button onClick={() => setToDelete(a)} className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleRestore(a.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0066b3]/10 px-2.5 py-1 text-xs font-semibold text-[#082552]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#082552]">Nouvelle affectation</h2>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Professeur *</label>
                <select required value={form.professeur_id} onChange={(e) => setForm({ ...form, professeur_id: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                  {profs.map((p) => <option key={p.id} value={p.id}>{p.prenom} {p.nom} ({p.matricule})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Cours *</label>
                  <select required value={form.cours_id} onChange={(e) => setForm({ ...form, cours_id: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                    {cours.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.intitule}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Classe *</label>
                  <select required value={form.classe_id} onChange={(e) => setForm({ ...form, classe_id: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                    {classes.map((cl) => <option key={cl.id} value={cl.id}>{cl.nom}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Jour *</label>
                  <select value={form.jour_semaine} onChange={(e) => setForm({ ...form, jour_semaine: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                    {Object.entries(JOURS_SEMAINE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Début (HH:MM) *</label>
                  <input type="time" required value={form.heure_debut} onChange={(e) => setForm({ ...form, heure_debut: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Fin (HH:MM) *</label>
                  <input type="time" required value={form.heure_fin} onChange={(e) => setForm({ ...form, heure_fin: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Salle</label>
                <input value={form.salle} onChange={(e) => setForm({ ...form, salle: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium">Annuler</button>
                <button type="submit" disabled={creating} className="rounded-xl bg-[#082552] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d336e] disabled:opacity-50">
                  {creating ? 'Création...' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(toDelete)}
        title="Archiver cette affectation ?"
        message="L’affectation sera archivée et restaurable depuis les archives."
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
