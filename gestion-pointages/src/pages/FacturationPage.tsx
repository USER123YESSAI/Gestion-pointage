import { useState } from 'react';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Calculator, Printer, CheckCircle, Trash2, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Facture, StatutFacture } from '../types/graphql';
import { MOIS_FR, extractGraphQLError, formatMoney } from '../lib/format';
import { ConfirmModal } from '../components/ConfirmModal';

const GET_FACTURES = gql`
  query GetFactures($mois: Int, $annee: Int, $professeur_id: ID, $trashed: Trashed) {
    factures(first: 50, mois: $mois, annee: $annee, professeur_id: $professeur_id, trashed: $trashed) {
      data {
        id
        reference
        mois
        annee
        nombre_seances
        total_heures
        taux_horaire
        montant_total
        statut
        date_generation
        deleted_at
        professeur {
          id
          matricule
          prenom
          nom
          statut
        }
      }
    }
  }
`;

const GENERER_FACTURES = gql`
  mutation GenererFactureMensuelle($mois: Int!, $annee: Int!) {
    genererFactureMensuelle(mois: $mois, annee: $annee) {
      id
      reference
    }
  }
`;

const UPDATE_FACTURE = gql`
  mutation UpdateFacture($id: ID!, $statut: StatutFacture) {
    updateFacture(id: $id, statut: $statut) {
      id
      statut
    }
  }
`;

const DELETE_FACTURE = gql`
  mutation DeleteFacture($id: ID!) {
    deleteFacture(id: $id) {
      id
    }
  }
`;

const RESTORE_FACTURE = gql`
  mutation RestoreFacture($id: ID!) {
    restoreFacture(id: $id) {
      id
    }
  }
`;

export function FacturationPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const now = new Date();

  const [mois, setMois] = useState<number>(now.getMonth() + 1);
  const [annee, setAnnee] = useState<number>(now.getFullYear());
  const [showTrashed, setShowTrashed] = useState(false);
  const [toDelete, setToDelete] = useState<Facture | null>(null);

  const profFilter = user?.role === 'PROFESSEUR' ? user.professeur_id ?? undefined : undefined;

  const { data, loading, refetch } = useQuery<{ factures: { data: Facture[] } }>(GET_FACTURES, {
    variables: { mois, annee, professeur_id: profFilter, trashed: showTrashed ? 'ONLY' : 'WITHOUT' },
  });

  const [generer, { loading: generating }] = useMutation(GENERER_FACTURES);
  const [updateFacture] = useMutation(UPDATE_FACTURE);
  const [deleteFacture, { loading: deleting }] = useMutation(DELETE_FACTURE);
  const [restoreFacture] = useMutation(RESTORE_FACTURE);

  const factures = data?.factures.data ?? [];
  const totalMontant = factures.reduce((acc, f) => acc + f.montant_total, 0);
  const totalHeures = factures.reduce((acc, f) => acc + f.total_heures, 0);

  const handleGenerate = async () => {
    try {
      await generer({ variables: { mois, annee } });
      notify(`Factures de ${MOIS_FR[mois - 1]} ${annee} générées / actualisées`, 'success');
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleStatut = async (id: string, statut: StatutFacture) => {
    try {
      await updateFacture({ variables: { id, statut } });
      notify(`Facture passée au statut ${statut}`, 'success');
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteFacture({ variables: { id: toDelete.id } });
      notify('Facture archivée', 'success');
      setToDelete(null);
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await restoreFacture({ variables: { id } });
      notify('Facture restaurée', 'success');
      await refetch();
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#082552]">Facturation & Rapports mensuels</h1>
          <p className="text-sm text-slate-500">
            Calcul automatique des heures effectuées et états de paie pour la comptabilité
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={mois}
            onChange={(e) => setMois(Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {MOIS_FR.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>

          <input
            type="number"
            value={annee}
            onChange={(e) => setAnnee(Number(e.target.value))}
            className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />

          {user?.role !== 'PROFESSEUR' && (
            <>
              <button
                onClick={() => setShowTrashed(!showTrashed)}
                className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                  showTrashed ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                {showTrashed ? 'Actives' : 'Archives'}
              </button>
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="inline-flex items-center gap-2 rounded-xl bg-[#082552] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d336e] disabled:opacity-50"
              >
                <Calculator className="h-4 w-4" />
                <span>{generating ? 'Calcul...' : 'Générer le mois'}</span>
              </button>
            </>
          )}

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimer / PDF</span>
          </button>
        </div>
      </div>

      {/* En-tête imprimable */}
      <div className="hidden print-only mb-6 border-b pb-4">
        <div className="flex items-center gap-3 mb-2">
          <img src="/logo-isi.jpg" alt="Groupe ISI" className="h-12 w-auto object-contain" />
          <div>
            <h2 className="text-xl font-bold text-[#082552]">Groupe ISI — État Mensuel des Heures</h2>
            <p className="text-sm text-slate-600">
              Période : {MOIS_FR[mois - 1]} {annee}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Nombre de factures</div>
          <div className="mt-1 text-2xl font-bold text-[#082552]">{factures.length}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Total heures validées</div>
          <div className="mt-1 text-2xl font-bold text-[#0066b3]">{totalHeures.toFixed(2)} h</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Montant total à payer</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">{formatMoney(totalMontant)}</div>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Référence</th>
              <th className="px-4 py-3 font-semibold">Professeur</th>
              <th className="px-4 py-3 font-semibold">Séances</th>
              <th className="px-4 py-3 font-semibold">Heures</th>
              <th className="px-4 py-3 font-semibold">Taux / h</th>
              <th className="px-4 py-3 font-semibold">Montant</th>
              <th className="px-4 py-3 font-semibold">Statut</th>
              {user?.role !== 'PROFESSEUR' && <th className="no-print px-4 py-3 text-right font-semibold">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && !factures.length ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">Chargement...</td>
              </tr>
            ) : factures.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  Aucune facture pour {MOIS_FR[mois - 1]} {annee}. Cliquez sur « Générer le mois ».
                </td>
              </tr>
            ) : (
              factures.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{f.reference}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#082552]">
                      {f.professeur.prenom} {f.professeur.nom}
                    </div>
                    <div className="text-xs text-slate-500">{f.professeur.statut}</div>
                  </td>
                  <td className="px-4 py-3">{f.nombre_seances}</td>
                  <td className="px-4 py-3 font-medium">{f.total_heures} h</td>
                  <td className="px-4 py-3">{formatMoney(f.taux_horaire)}</td>
                  <td className="px-4 py-3 font-bold text-[#082552]">{formatMoney(f.montant_total)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        f.statut === 'PAYEE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : f.statut === 'VALIDEE'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {f.statut}
                    </span>
                  </td>
                  {user?.role !== 'PROFESSEUR' && (
                    <td className="no-print px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {!showTrashed ? (
                          <>
                            {f.statut === 'BROUILLON' && (
                              <button
                                onClick={() => handleStatut(f.id, 'VALIDEE')}
                                className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                              >
                                Valider
                              </button>
                            )}
                            {f.statut === 'VALIDEE' && (
                              <button
                                onClick={() => handleStatut(f.id, 'PAYEE')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                              >
                                <CheckCircle className="h-3.5 w-3.5" /> Payer
                              </button>
                            )}
                            <button
                              onClick={() => setToDelete(f)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Archiver"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleRestore(f.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#0066b3]/10 px-2.5 py-1 text-xs font-semibold text-[#082552]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Restaurer
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(toDelete)}
        title="Archiver cette facture ?"
        message={`La facture ${toDelete?.reference ?? ''} sera archivée.`}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
