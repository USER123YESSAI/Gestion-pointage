import { useState, type FormEvent } from 'react';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Plus, Pencil, Trash2, RotateCcw, Users, X } from 'lucide-react';
import type { Classe, Niveau } from '../types/graphql';
import { useToast } from '../context/ToastContext';
import { extractGraphQLError } from '../lib/format';
import { ConfirmModal } from '../components/ConfirmModal';

const GET_CLASSES = gql`
  query GetClasses($niveau: Niveau, $trashed: Trashed) {
    classes(first: 100, niveau: $niveau, trashed: $trashed, orderBy: [{ column: NOM, order: ASC }]) {
      data {
        id
        nom
        niveau
        filiere
        annee_academique
        capacite
        nombre_etudiants
        deleted_at
        etudiants {
          id
          matricule
          prenom
          nom
          email
        }
      }
    }
  }
`;

const CREATE_CLASSE = gql`
  mutation CreateClasse($input: CreateClasseInput!) {
    createClasse(input: $input) { id }
  }
`;

const UPDATE_CLASSE = gql`
  mutation UpdateClasse($input: UpdateClasseInput!) {
    updateClasse(input: $input) { id }
  }
`;

const DELETE_CLASSE = gql`
  mutation DeleteClasse($id: ID!) {
    deleteClasse(id: $id) { id }
  }
`;

const RESTORE_CLASSE = gql`
  mutation RestoreClasse($id: ID!) {
    restoreClasse(id: $id) { id }
  }
`;

const EMPTY_FORM = {
  nom: '',
  niveau: 'L3' as Niveau,
  filiere: 'Génie Logiciel',
  annee_academique: '2026-2027',
  capacite: '40',
};

export function ClassesPage() {
  const { notify } = useToast();
  const [niveauFilter, setNiveauFilter] = useState('');
  const [showTrashed, setShowTrashed] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Classe | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedClasse, setSelectedClasse] = useState<Classe | null>(null);
  const [toDelete, setToDelete] = useState<Classe | null>(null);

  const { data, loading, refetch } = useQuery<{ classes: { data: Classe[] } }>(GET_CLASSES, {
    variables: {
      niveau: niveauFilter || undefined,
      trashed: showTrashed ? 'ONLY' : 'WITHOUT',
    },
  });

  const [createClasse, { loading: creating }] = useMutation(CREATE_CLASSE);
  const [updateClasse, { loading: updating }] = useMutation(UPDATE_CLASSE);
  const [deleteClasse, { loading: deleting }] = useMutation(DELETE_CLASSE);
  const [restoreClasse] = useMutation(RESTORE_CLASSE);

  const classes = data?.classes.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c: Classe) => {
    setEditing(c);
    setForm({
      nom: c.nom,
      niveau: c.niveau,
      filiere: c.filiere,
      annee_academique: c.annee_academique,
      capacite: String(c.capacite),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      nom: form.nom,
      niveau: form.niveau,
      filiere: form.filiere,
      annee_academique: form.annee_academique,
      capacite: Number(form.capacite),
    };
    try {
      if (editing) {
        await updateClasse({ variables: { input: { id: editing.id, ...payload } } });
        notify('Classe mise à jour', 'success');
      } else {
        await createClasse({ variables: { input: payload } });
        notify('Classe créée avec succès', 'success');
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
      await deleteClasse({ variables: { id: toDelete.id } });
      notify('Classe archivée', 'success');
      setToDelete(null);
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await restoreClasse({ variables: { id } });
      notify('Classe restaurée', 'success');
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#082552]">Gestion des classes</h1>
          <p className="text-sm text-slate-500">Promotions, filières et effectifs étudiants</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#082552] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d336e]"
        >
          <Plus className="h-4 w-4" />
          <span>Nouvelle classe</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={niveauFilter}
          onChange={(e) => setNiveauFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Tous niveaux</option>
          {(['L1', 'L2', 'L3', 'M1', 'M2'] as Niveau[]).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <button
          onClick={() => setShowTrashed(!showTrashed)}
          className={`rounded-xl border px-3.5 py-2 text-sm font-medium ${
            showTrashed ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-white border-slate-300 text-slate-700'
          }`}
        >
          {showTrashed ? 'Liste active' : 'Archives'}
        </button>
      </div>

      {loading && !classes.length ? (
        <div className="text-slate-500">Chargement des classes...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((c) => (
            <div key={c.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-md bg-[#0066b3]/10 px-2.5 py-0.5 text-xs font-bold text-[#082552]">
                    {c.niveau}
                  </span>
                  <span className="text-xs text-slate-400">{c.annee_academique}</span>
                </div>
                <h3 className="mt-2 font-bold text-[#082552] text-lg">{c.nom}</h3>
                <p className="text-sm text-slate-500">{c.filiere}</p>
                <div className="mt-3 text-xs text-slate-600">
                  Effectif : <strong>{c.nombre_etudiants}</strong> / {c.capacite} étudiants
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  onClick={() => setSelectedClasse(c)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0066b3] hover:underline"
                >
                  <Users className="h-3.5 w-3.5" /> Voir étudiants
                </button>
                {!showTrashed ? (
                  <div className="inline-flex items-center gap-1">
                    <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => setToDelete(c)} className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleRestore(c.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0066b3]/10 px-2.5 py-1 text-xs font-semibold text-[#082552]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Création / Édition */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#082552]">{editing ? 'Modifier la classe' : 'Nouvelle classe'}</h2>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nom *</label>
                <input required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" placeholder="L3 Génie Logiciel B" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Niveau *</label>
                  <select value={form.niveau} onChange={(e) => setForm({ ...form, niveau: e.target.value as Niveau })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                    {(['L1', 'L2', 'L3', 'M1', 'M2'] as Niveau[]).map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Capacité *</label>
                  <input type="number" min={1} max={500} required value={form.capacite} onChange={(e) => setForm({ ...form, capacite: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Filière *</label>
                  <input required value={form.filiere} onChange={(e) => setForm({ ...form, filiere: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Année académique *</label>
                  <input required pattern="\d{4}-\d{4}" value={form.annee_academique} onChange={(e) => setForm({ ...form, annee_academique: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" placeholder="2026-2027" />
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

      {/* Modal Étudiants de la classe */}
      {selectedClasse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#082552]">
                Étudiants — {selectedClasse.nom} ({selectedClasse.nombre_etudiants})
              </h2>
              <button onClick={() => setSelectedClasse(null)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <div className="overflow-y-auto divide-y divide-slate-100">
              {(selectedClasse.etudiants ?? []).length === 0 ? (
                <p className="text-sm text-slate-500 py-4">Aucun étudiant inscrit dans cette classe.</p>
              ) : (
                (selectedClasse.etudiants ?? []).map((e) => (
                  <div key={e.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <span className="font-medium text-[#082552]">{e.prenom} {e.nom}</span>
                      <div className="text-xs text-slate-500">{e.email}</div>
                    </div>
                    <span className="font-mono text-xs text-slate-500">{e.matricule}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(toDelete)}
        title="Archiver cette classe ?"
        message={`La classe ${toDelete?.nom ?? ''} sera archivée.`}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
