import { useState, type FormEvent } from 'react';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Plus, Search, Pencil, Trash2, RotateCcw, X } from 'lucide-react';
import type { Professeur, StatutProfesseur } from '../types/graphql';
import { useToast } from '../context/ToastContext';
import { extractGraphQLError, formatMoney } from '../lib/format';
import { ConfirmModal } from '../components/ConfirmModal';

const GET_PROFESSEURS = gql`
  query GetProfesseurs($recherche: String, $statut: StatutProfesseur, $trashed: Trashed) {
    professeurs(first: 100, recherche: $recherche, statut: $statut, trashed: $trashed) {
      data {
        id
        matricule
        prenom
        nom
        email
        telephone
        specialite
        statut
        grade
        taux_horaire
        actif
        deleted_at
      }
    }
  }
`;

const CREATE_PROF = gql`
  mutation CreateProfesseur($input: CreateProfesseurInput!) {
    createProfesseur(input: $input) { id }
  }
`;

const UPDATE_PROF = gql`
  mutation UpdateProfesseur($input: UpdateProfesseurInput!) {
    updateProfesseur(input: $input) { id }
  }
`;

const DELETE_PROF = gql`
  mutation DeleteProfesseur($id: ID!) {
    deleteProfesseur(id: $id) { id }
  }
`;

const RESTORE_PROF = gql`
  mutation RestoreProfesseur($id: ID!) {
    restoreProfesseur(id: $id) { id }
  }
`;

const EMPTY_FORM = {
  matricule: '',
  prenom: '',
  nom: '',
  email: '',
  telephone: '',
  specialite: '',
  statut: 'VACATAIRE' as StatutProfesseur,
  grade: '',
  taux_horaire: '15000',
};

export function ProfesseursPage() {
  const { notify } = useToast();
  const [recherche, setRecherche] = useState('');
  const [statutFilter, setStatutFilter] = useState<string>('');
  const [showTrashed, setShowTrashed] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Professeur | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [toDelete, setToDelete] = useState<Professeur | null>(null);

  const { data, loading, refetch } = useQuery<{ professeurs: { data: Professeur[] } }>(GET_PROFESSEURS, {
    variables: {
      recherche: recherche || undefined,
      statut: statutFilter || undefined,
      trashed: showTrashed ? 'ONLY' : 'WITHOUT',
    },
  });

  const [createProf, { loading: creating }] = useMutation(CREATE_PROF);
  const [updateProf, { loading: updating }] = useMutation(UPDATE_PROF);
  const [deleteProf, { loading: deleting }] = useMutation(DELETE_PROF);
  const [restoreProf] = useMutation(RESTORE_PROF);

  const profs = data?.professeurs.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: Professeur) => {
    setEditing(p);
    setForm({
      matricule: p.matricule,
      prenom: p.prenom,
      nom: p.nom,
      email: p.email,
      telephone: p.telephone ?? '',
      specialite: p.specialite ?? '',
      statut: p.statut,
      grade: p.grade ?? '',
      taux_horaire: p.taux_horaire ? String(p.taux_horaire) : '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      matricule: form.matricule,
      prenom: form.prenom,
      nom: form.nom,
      email: form.email,
      telephone: form.telephone || null,
      specialite: form.specialite || null,
      statut: form.statut,
      grade: form.grade || null,
      taux_horaire: form.taux_horaire ? Number(form.taux_horaire) : null,
    };

    try {
      if (editing) {
        await updateProf({ variables: { input: { id: editing.id, ...payload } } });
        notify('Professeur mis à jour', 'success');
      } else {
        await createProf({ variables: { input: payload } });
        notify('Professeur ajouté avec succès', 'success');
      }
      setModalOpen(false);
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteProf({ variables: { id: toDelete.id } });
      notify('Professeur archivé', 'success');
      setToDelete(null);
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await restoreProf({ variables: { id } });
      notify('Professeur restauré', 'success');
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#082552]">Gestion des professeurs</h1>
          <p className="text-sm text-slate-500">Enrôlement et suivi des enseignants permanents et vacataires</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#082552] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d336e]"
        >
          <Plus className="h-4 w-4" />
          <span>Nouveau professeur</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Rechercher par matricule, nom, email, spécialité..."
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm"
          />
        </div>
        <select
          value={statutFilter}
          onChange={(e) => setStatutFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Tous statuts</option>
          <option value="PERMANENT">Permanent</option>
          <option value="VACATAIRE">Vacataire</option>
        </select>
        <button
          onClick={() => setShowTrashed(!showTrashed)}
          className={`rounded-xl border px-3.5 py-2 text-sm font-medium ${
            showTrashed ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-white border-slate-300 text-slate-700'
          }`}
        >
          {showTrashed ? 'Voir actifs' : 'Archives'}
        </button>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Matricule</th>
              <th className="px-4 py-3 font-semibold">Nom complet</th>
              <th className="px-4 py-3 font-semibold">Spécialité / Grade</th>
              <th className="px-4 py-3 font-semibold">Statut</th>
              <th className="px-4 py-3 font-semibold">Taux horaire</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !profs.length ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Chargement...</td></tr>
            ) : profs.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Aucun professeur trouvé.</td></tr>
            ) : (
              profs.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-mono text-xs">{p.matricule}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#082552]">{p.prenom} {p.nom}</div>
                    <div className="text-xs text-slate-500">{p.email} {p.telephone ? `· ${p.telephone}` : ''}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{p.specialite || '—'}</div>
                    <div className="text-xs text-slate-500">{p.grade || ''}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.statut === 'PERMANENT' ? 'bg-[#0066b3]/15 text-[#082552]' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {p.statut}
                    </span>
                  </td>
                  <td className="px-4 py-3">{p.taux_horaire ? formatMoney(p.taux_horaire) : 'Défaut'}</td>
                  <td className="px-4 py-3 text-right">
                    {!showTrashed ? (
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0066b3]">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button onClick={() => setToDelete(p)} className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleRestore(p.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0066b3]/10 px-2.5 py-1 text-xs font-semibold text-[#082552]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                      </button>
                    )}
                  </td>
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
              <h2 className="text-lg font-bold text-[#082552]">
                {editing ? 'Modifier le professeur' : 'Nouveau professeur'}
              </h2>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Matricule *</label>
                  <input required value={form.matricule} onChange={(e) => setForm({ ...form, matricule: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" placeholder="PROF-006" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Statut *</label>
                  <select value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value as StatutProfesseur })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                    <option value="VACATAIRE">Vacataire</option>
                    <option value="PERMANENT">Permanent</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Prénom *</label>
                  <input required value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Nom *</label>
                  <input required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                  <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Téléphone</label>
                  <input value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Spécialité</label>
                  <input value={form.specialite} onChange={(e) => setForm({ ...form, specialite: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Grade</label>
                  <input value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Taux/h (FCFA)</label>
                  <input type="number" min={0} value={form.taux_horaire} onChange={(e) => setForm({ ...form, taux_horaire: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium">Annuler</button>
                <button type="submit" disabled={creating || updating} className="rounded-xl bg-[#082552] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d336e] disabled:opacity-50">
                  {creating || updating ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(toDelete)}
        title="Archiver ce professeur ?"
        message={`${toDelete?.prenom ?? ''} ${toDelete?.nom ?? ''} sera archivé et restaurable depuis les archives.`}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
