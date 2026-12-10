import { useState, type FormEvent } from 'react';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Plus, Search, Pencil, Trash2, RotateCcw, X } from 'lucide-react';
import type { Cours, Niveau, Periodicite } from '../types/graphql';
import { useToast } from '../context/ToastContext';
import { extractGraphQLError } from '../lib/format';
import { ConfirmModal } from '../components/ConfirmModal';

const GET_COURS = gql`
  query GetCours($recherche: String, $niveau: Niveau, $trashed: Trashed) {
    coursListe(first: 100, recherche: $recherche, niveau: $niveau, trashed: $trashed) {
      data {
        id
        code
        intitule
        module
        filiere
        niveau
        periodicite
        volume_horaire
        description
        deleted_at
      }
    }
  }
`;

const CREATE_COURS = gql`
  mutation CreateCours($input: CreateCoursInput!) {
    createCours(input: $input) { id }
  }
`;

const UPDATE_COURS = gql`
  mutation UpdateCours($input: UpdateCoursInput!) {
    updateCours(input: $input) { id }
  }
`;

const DELETE_COURS = gql`
  mutation DeleteCours($id: ID!) {
    deleteCours(id: $id) { id }
  }
`;

const RESTORE_COURS = gql`
  mutation RestoreCours($id: ID!) {
    restoreCours(id: $id) { id }
  }
`;

const EMPTY_FORM = {
  code: '',
  intitule: '',
  module: '',
  filiere: 'Génie Logiciel',
  niveau: 'L3' as Niveau,
  periodicite: 'HEBDOMADAIRE' as Periodicite,
  volume_horaire: '30',
  description: '',
};

export function CoursPage() {
  const { notify } = useToast();
  const [recherche, setRecherche] = useState('');
  const [niveauFilter, setNiveauFilter] = useState('');
  const [showTrashed, setShowTrashed] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Cours | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [toDelete, setToDelete] = useState<Cours | null>(null);

  const { data, loading, refetch } = useQuery<{ coursListe: { data: Cours[] } }>(GET_COURS, {
    variables: {
      recherche: recherche || undefined,
      niveau: niveauFilter || undefined,
      trashed: showTrashed ? 'ONLY' : 'WITHOUT',
    },
  });

  const [createCours, { loading: creating }] = useMutation(CREATE_COURS);
  const [updateCours, { loading: updating }] = useMutation(UPDATE_COURS);
  const [deleteCours, { loading: deleting }] = useMutation(DELETE_COURS);
  const [restoreCours] = useMutation(RESTORE_COURS);

  const cours = data?.coursListe.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c: Cours) => {
    setEditing(c);
    setForm({
      code: c.code,
      intitule: c.intitule,
      module: c.module,
      filiere: c.filiere,
      niveau: c.niveau,
      periodicite: c.periodicite,
      volume_horaire: String(c.volume_horaire),
      description: c.description ?? '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      code: form.code,
      intitule: form.intitule,
      module: form.module,
      filiere: form.filiere,
      niveau: form.niveau,
      periodicite: form.periodicite,
      volume_horaire: Number(form.volume_horaire),
      description: form.description || null,
    };
    try {
      if (editing) {
        await updateCours({ variables: { input: { id: editing.id, ...payload } } });
        notify('Cours mis à jour', 'success');
      } else {
        await createCours({ variables: { input: payload } });
        notify('Cours créé avec succès', 'success');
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
      await deleteCours({ variables: { id: toDelete.id } });
      notify('Cours archivé', 'success');
      setToDelete(null);
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await restoreCours({ variables: { id } });
      notify('Cours restauré', 'success');
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#082552]">Gestion des cours & modules</h1>
          <p className="text-sm text-slate-500">Organisation par module, filière, niveau et périodicité</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#082552] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d336e]"
        >
          <Plus className="h-4 w-4" />
          <span>Nouveau cours</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Rechercher par code, intitulé, module, filière..."
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm"
          />
        </div>
        <select
          value={niveauFilter}
          onChange={(e) => setNiveauFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">Tous niveaux</option>
          {(['L1', 'L2', 'L3', 'M1', 'M2'] as Niveau[]).map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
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
              <th className="px-4 py-3 font-semibold">Code</th>
              <th className="px-4 py-3 font-semibold">Intitulé & Module</th>
              <th className="px-4 py-3 font-semibold">Filière / Niveau</th>
              <th className="px-4 py-3 font-semibold">Périodicité</th>
              <th className="px-4 py-3 font-semibold">Volume</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !cours.length ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Chargement...</td></tr>
            ) : cours.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Aucun cours trouvé.</td></tr>
            ) : (
              cours.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0066b3]">{c.code}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#082552]">{c.intitule}</div>
                    <div className="text-xs text-slate-500">Module : {c.module}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span>{c.filiere}</span>{' '}
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold">{c.niveau}</span>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-600">{c.periodicite}</td>
                  <td className="px-4 py-3">{c.volume_horaire} h</td>
                  <td className="px-4 py-3 text-right">
                    {!showTrashed ? (
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0066b3]">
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
              <h2 className="text-lg font-bold text-[#082552]">{editing ? 'Modifier le cours' : 'Nouveau cours'}</h2>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Code *</label>
                  <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" placeholder="INF-401" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Intitulé *</label>
                  <input required value={form.intitule} onChange={(e) => setForm({ ...form, intitule: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Module *</label>
                  <input required value={form.module} onChange={(e) => setForm({ ...form, module: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Filière *</label>
                  <input required value={form.filiere} onChange={(e) => setForm({ ...form, filiere: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Niveau *</label>
                  <select value={form.niveau} onChange={(e) => setForm({ ...form, niveau: e.target.value as Niveau })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                    {(['L1', 'L2', 'L3', 'M1', 'M2'] as Niveau[]).map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Périodicité *</label>
                  <select value={form.periodicite} onChange={(e) => setForm({ ...form, periodicite: e.target.value as Periodicite })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                    <option value="HEBDOMADAIRE">Hebdomadaire</option>
                    <option value="BI_MENSUEL">Bi-mensuel</option>
                    <option value="MENSUEL">Mensuel</option>
                    <option value="PONCTUEL">Ponctuel</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Volume (h) *</label>
                  <input type="number" min={1} required value={form.volume_horaire} onChange={(e) => setForm({ ...form, volume_horaire: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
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
        title="Archiver ce cours ?"
        message={`Le cours ${toDelete?.intitule ?? ''} sera archivé.`}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
