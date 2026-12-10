import { useState } from 'react';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Bell, Check, CheckCheck, RefreshCw, Trash2, RotateCcw } from 'lucide-react';
import type { Alerte } from '../types/graphql';
import { useToast } from '../context/ToastContext';
import { extractGraphQLError } from '../lib/format';
import { ConfirmModal } from '../components/ConfirmModal';

const GET_ALERTES = gql`
  query GetAlertes($trashed: Trashed) {
    alertes(first: 50, trashed: $trashed, orderBy: [{ column: CREATED_AT, order: DESC }]) {
      data {
        id
        type
        date_seance
        message
        lue
        resolue
        deleted_at
        professeur {
          id
          prenom
          nom
        }
      }
    }
  }
`;

const VERIFIER_ABSENCES = gql`
  mutation VerifierAbsences {
    verifierAbsences {
      id
    }
  }
`;

const UPDATE_ALERTE = gql`
  mutation UpdateAlerte($id: ID!, $lue: Boolean, $resolue: Boolean) {
    updateAlerte(id: $id, lue: $lue, resolue: $resolue) {
      id
      lue
      resolue
    }
  }
`;

const DELETE_ALERTE = gql`
  mutation DeleteAlerte($id: ID!) {
    deleteAlerte(id: $id) {
      id
    }
  }
`;

const RESTORE_ALERTE = gql`
  mutation RestoreAlerte($id: ID!) {
    restoreAlerte(id: $id) {
      id
    }
  }
`;

export function AlertesPage() {
  const { notify } = useToast();
  const [showTrashed, setShowTrashed] = useState(false);
  const [toDelete, setToDelete] = useState<Alerte | null>(null);

  const { data, loading, refetch } = useQuery<{ alertes: { data: Alerte[] } }>(GET_ALERTES, {
    variables: { trashed: showTrashed ? 'ONLY' : 'WITHOUT' },
  });

  const [verifierAbsences, { loading: checking }] = useMutation(VERIFIER_ABSENCES);
  const [updateAlerte] = useMutation(UPDATE_ALERTE);
  const [deleteAlerte, { loading: deleting }] = useMutation(DELETE_ALERTE);
  const [restoreAlerte] = useMutation(RESTORE_ALERTE);

  const alertes = data?.alertes.data ?? [];

  const handleCheckAbsences = async () => {
    try {
      const res = await verifierAbsences();
      const count = (res.data as { verifierAbsences: unknown[] } | undefined)?.verifierAbsences?.length ?? 0;
      notify(`Vérification terminée : ${count} alerte(s) d'absence détectée(s).`, 'info');
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleUpdate = async (id: string, patch: { lue?: boolean; resolue?: boolean }) => {
    try {
      await updateAlerte({ variables: { id, ...patch } });
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteAlerte({ variables: { id: toDelete.id } });
      notify('Alerte archivée', 'success');
      setToDelete(null);
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await restoreAlerte({ variables: { id } });
      notify('Alerte restaurée', 'success');
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#082552]">Alertes Scolarité</h1>
          <p className="text-sm text-slate-500">Suivi automatique des retards, absences et tentatives hors plage</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowTrashed(!showTrashed)}
            className={`rounded-xl border px-3.5 py-2 text-sm font-medium ${
              showTrashed ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-white border-slate-300 text-slate-700'
            }`}
          >
            {showTrashed ? 'Liste active' : 'Archives'}
          </button>
          <button
            onClick={handleCheckAbsences}
            disabled={checking}
            className="inline-flex items-center gap-2 rounded-xl bg-[#082552] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d336e] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
            <span>Détecter les absences du jour</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {loading && !alertes.length ? (
          <div className="p-8 text-center text-slate-500">Chargement des alertes...</div>
        ) : alertes.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <Bell className="h-8 w-8 mx-auto mb-2 text-slate-300" />
            Aucune alerte {showTrashed ? 'archivée' : 'active'}.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {alertes.map((a) => (
              <div key={a.id} className={`p-4 flex flex-wrap items-center justify-between gap-4 ${!a.lue ? 'bg-[#5eb9d3]/10' : ''}`}>
                <div className="flex items-start gap-3 flex-1 min-w-[260px]">
                  <span
                    className={`rounded-md px-2.5 py-1 text-xs font-bold shrink-0 ${
                      a.type === 'ABSENCE'
                        ? 'bg-rose-100 text-rose-700'
                        : a.type === 'RETARD'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {a.type}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-[#082552]">{a.message}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Date : {a.date_seance} · Professeur : {a.professeur.prenom} {a.professeur.nom}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!showTrashed ? (
                    <>
                      {!a.lue && (
                        <button
                          onClick={() => handleUpdate(a.id, { lue: true })}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Check className="h-3.5 w-3.5" /> Marquer lue
                        </button>
                      )}
                      {!a.resolue ? (
                        <button
                          onClick={() => handleUpdate(a.id, { lue: true, resolue: true })}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Résoudre
                        </button>
                      ) : (
                        <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                          Résolue
                        </span>
                      )}
                      <button
                        onClick={() => setToDelete(a)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Archiver"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleRestore(a.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0066b3]/10 px-3 py-1.5 text-xs font-semibold text-[#082552] hover:bg-[#0066b3]/15"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(toDelete)}
        title="Archiver cette alerte ?"
        message="L’alerte sera marquée comme supprimée et déplacée dans les archives."
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
