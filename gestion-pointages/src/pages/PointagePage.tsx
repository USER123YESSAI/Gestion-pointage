import { useState } from 'react';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { CheckCircle2, Clock, Archive, Trash2, RotateCcw, Calendar, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Pointage, SeanceDuJour } from '../types/graphql';
import { extractGraphQLError } from '../lib/format';
import { ConfirmModal } from '../components/ConfirmModal';

const SEANCES_DU_JOUR = gql`
  query SeancesDuJour($date: Date, $professeur_id: ID) {
    seancesDuJour(date: $date, professeur_id: $professeur_id) {
      date_seance
      etat_fenetre
      peut_pointer
      ouverture_pointage
      fermeture_pointage
      affectation {
        id
        heure_debut
        heure_fin
        salle
        professeur {
          id
          prenom
          nom
          matricule
        }
        cours {
          id
          code
          intitule
        }
        classe {
          id
          nom
        }
      }
      pointage {
        id
        statut
        heure_pointage
        ecart_minutes
      }
    }
  }
`;

const HISTORIQUE_POINTAGES = gql`
  query HistoriquePointages($professeur_id: ID, $trashed: Trashed) {
    pointages(first: 40, professeur_id: $professeur_id, trashed: $trashed, orderBy: [{ column: HEURE_POINTAGE, order: DESC }]) {
      data {
        id
        date_seance
        heure_debut_prevue
        heure_pointage
        statut
        ecart_minutes
        duree_minutes
        deleted_at
        professeur {
          id
          prenom
          nom
        }
        affectation {
          id
          cours {
            code
            intitule
          }
          classe {
            nom
          }
        }
      }
    }
  }
`;

const POINTER_MUTATION = gql`
  mutation Pointer($affectation_id: ID!, $date_seance: Date, $commentaire: String) {
    pointer(affectation_id: $affectation_id, date_seance: $date_seance, commentaire: $commentaire) {
      id
      statut
      ecart_minutes
    }
  }
`;

const DELETE_POINTAGE = gql`
  mutation DeletePointage($id: ID!) {
    deletePointage(id: $id) {
      id
    }
  }
`;

const RESTORE_POINTAGE = gql`
  mutation RestorePointage($id: ID!) {
    restorePointage(id: $id) {
      id
    }
  }
`;

export function PointagePage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const profFilter = user?.role === 'PROFESSEUR' ? user.professeur_id ?? undefined : undefined;

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [showTrashed, setShowTrashed] = useState(false);
  const [toDelete, setToDelete] = useState<Pointage | null>(null);

  const { data: seancesData, loading: loadingSeances, refetch: refetchSeances } = useQuery<{
    seancesDuJour: SeanceDuJour[];
  }>(SEANCES_DU_JOUR, {
    variables: { date: selectedDate, professeur_id: profFilter },
  });

  const { data: histData, loading: loadingHist, refetch: refetchHist } = useQuery<{
    pointages: { data: Pointage[] };
  }>(HISTORIQUE_POINTAGES, {
    variables: { professeur_id: profFilter, trashed: showTrashed ? 'ONLY' : 'WITHOUT' },
  });

  const [pointer, { loading: pointing }] = useMutation(POINTER_MUTATION);
  const [deletePointage, { loading: deleting }] = useMutation(DELETE_POINTAGE);
  const [restorePointage] = useMutation(RESTORE_POINTAGE);

  const seances = seancesData?.seancesDuJour ?? [];
  const pointages = histData?.pointages.data ?? [];

  const handlePointer = async (affectationId: string) => {
    try {
      const res = await pointer({
        variables: { affectation_id: affectationId, date_seance: selectedDate },
      });
      const created = (res.data as { pointer: { statut: string; ecart_minutes: number } } | undefined)?.pointer;
      notify(
        `Pointage enregistré (${created?.statut ?? 'OK'}, écart : ${created?.ecart_minutes ?? 0} min)`,
        'success'
      );
      await Promise.all([refetchSeances(), refetchHist()]);
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await deletePointage({ variables: { id: toDelete.id } });
      notify('Pointage archivé', 'success');
      setToDelete(null);
      await Promise.all([refetchSeances(), refetchHist()]);
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await restorePointage({ variables: { id } });
      notify('Pointage restauré', 'success');
      await Promise.all([refetchSeances(), refetchHist()]);
    } catch (err) {
      notify(extractGraphQLError(err), 'error');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#082552]">Pointage des séances</h1>
          <p className="text-sm text-slate-500">
            Règle : pointage autorisé de 30 min avant le début du cours jusqu’à 30 min après
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-slate-500" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Séances du jour */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-800">Séances planifiées ({selectedDate})</h2>
        {loadingSeances && !seances.length ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-slate-500 text-sm">
            Chargement des séances...
          </div>
        ) : seances.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-slate-500 text-sm">
            Aucune séance planifiée pour cette date.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {seances.map((s) => {
              const badgeMap = {
                OUVERT: 'bg-emerald-100 text-emerald-800',
                POINTE: 'bg-[#0066b3]/15 text-[#082552]',
                A_VENIR: 'bg-slate-100 text-slate-700',
                EXPIRE: 'bg-rose-100 text-rose-800',
              };
              const labelMap = {
                OUVERT: 'Fenêtre ouverte (±30 min)',
                POINTE: `Pointé (${s.pointage?.statut})`,
                A_VENIR: 'À venir',
                EXPIRE: 'Fenêtre expirée',
              };

              return (
                <div key={s.affectation.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-[#0066b3]">{s.affectation.cours.code}</span>
                        <h3 className="font-semibold text-[#082552]">{s.affectation.cours.intitule}</h3>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold shrink-0 ${badgeMap[s.etat_fenetre]}`}>
                        {labelMap[s.etat_fenetre]}
                      </span>
                    </div>

                    <div className="mt-3 text-sm text-slate-600 space-y-1">
                      <div>
                        <span className="font-medium text-slate-800">Professeur :</span>{' '}
                        {s.affectation.professeur.prenom} {s.affectation.professeur.nom}
                      </div>
                      <div>
                        <span className="font-medium text-slate-800">Classe :</span> {s.affectation.classe.nom}
                        {s.affectation.salle ? ` · ${s.affectation.salle}` : ''}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          Cours : <strong>{s.affectation.heure_debut} – {s.affectation.heure_fin}</strong>
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">
                        Plage : {s.ouverture_pointage.slice(11, 16)} → {s.fermeture_pointage.slice(11, 16)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    {s.etat_fenetre === 'POINTE' && s.pointage ? (
                      <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>
                          Pointé à {s.pointage.heure_pointage.slice(11, 16)} (écart {s.pointage.ecart_minutes >= 0 ? `+${s.pointage.ecart_minutes}` : s.pointage.ecart_minutes} min)
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 w-full justify-between">
                        {!s.peut_pointer ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                            <XCircle className="h-3.5 w-3.5 text-slate-400" />
                            <span>
                              {s.etat_fenetre === 'A_VENIR'
                                ? `Ouverture à ${s.ouverture_pointage.slice(11, 16)}`
                                : 'Créneau dépassé'}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <Clock className="h-3.5 w-3.5" />
                            <span>Pointage disponible</span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePointer(s.affectation.id)}
                          disabled={pointing}
                          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                            s.peut_pointer
                              ? 'bg-[#082552] text-white hover:bg-[#0d336e]'
                              : 'border border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Pointer</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Historique des pointages */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-800">Historique des pointages</h2>
          {user?.role !== 'PROFESSEUR' && (
            <button
              onClick={() => setShowTrashed(!showTrashed)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                showTrashed ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-white border-slate-300 text-slate-700'
              }`}
            >
              <Archive className="h-3.5 w-3.5" />
              <span>{showTrashed ? 'Liste active' : 'Archives'}</span>
            </button>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Professeur</th>
                <th className="px-4 py-3 font-semibold">Cours / Classe</th>
                <th className="px-4 py-3 font-semibold">Heure pointage</th>
                <th className="px-4 py-3 font-semibold">Statut</th>
                <th className="px-4 py-3 font-semibold">Durée</th>
                {user?.role !== 'PROFESSEUR' && <th className="px-4 py-3 text-right font-semibold">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingHist && !pointages.length ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">Chargement...</td>
                </tr>
              ) : pointages.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">Aucun pointage trouvé.</td>
                </tr>
              ) : (
                pointages.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 whitespace-nowrap">{p.date_seance}</td>
                    <td className="px-4 py-3 font-medium text-[#082552]">
                      {p.professeur.prenom} {p.professeur.nom}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{p.affectation.cours.intitule}</div>
                      <div className="text-xs text-slate-500">{p.affectation.classe.nom}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {p.heure_pointage.slice(11, 16)}{' '}
                      <span className="text-xs text-slate-400">(prévu {p.heure_debut_prevue})</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          p.statut === 'PRESENT'
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.statut === 'RETARD'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {p.statut} ({p.ecart_minutes >= 0 ? `+${p.ecart_minutes}` : p.ecart_minutes}m)
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{(p.duree_minutes / 60).toFixed(1)} h</td>
                    {user?.role !== 'PROFESSEUR' && (
                      <td className="px-4 py-3 text-right">
                        {!showTrashed ? (
                          <button
                            onClick={() => setToDelete(p)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title="Archiver"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleRestore(p.id)}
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
      </section>

      <ConfirmModal
        open={Boolean(toDelete)}
        title="Archiver ce pointage ?"
        message="Le pointage sera marqué comme supprimé et ne sera plus comptabilisé dans la facturation."
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
