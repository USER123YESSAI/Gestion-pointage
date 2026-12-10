import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  GraduationCap,
  CalendarCheck,
  AlertTriangle,
  Clock,
  Wallet,
  ArrowRight,
} from 'lucide-react';
import type { Alerte, DashboardStats } from '../types/graphql';
import { formatMoney } from '../lib/format';

const DASHBOARD_QUERY = gql`
  query DashboardOverview {
    dashboardStats {
      total_professeurs
      total_cours
      total_classes
      seances_aujourdhui
      pointages_aujourdhui
      retards_aujourdhui
      alertes_non_lues
      heures_mois_courant
      montant_estime_mois
      factures_en_attente
      heure_serveur
    }
    alertes(first: 5, lue: false) {
      data {
        id
        type
        message
        date_seance
        professeur {
          prenom
          nom
        }
      }
    }
  }
`;

export function DashboardPage() {
  const { data, loading, error } = useQuery<{
    dashboardStats: DashboardStats;
    alertes: { data: Alerte[] };
  }>(DASHBOARD_QUERY);

  const stats = data?.dashboardStats;
  const alertes = data?.alertes.data ?? [];

  if (loading && !stats) {
    return <div className="text-slate-500">Chargement du tableau de bord...</div>;
  }

  if (error) {
    return (
      <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-rose-800 text-sm">
        Impossible de charger le tableau de bord : {error.message}
      </div>
    );
  }

  const cards = [
    {
      label: 'Séances aujourd’hui',
      value: `${stats?.pointages_aujourdhui ?? 0} / ${stats?.seances_aujourdhui ?? 0}`,
      sub: `${stats?.retards_aujourdhui ?? 0} retard(s)`,
      icon: CalendarCheck,
      color: 'bg-[#0066b3]/10 text-[#0066b3]',
    },
    {
      label: 'Professeurs actifs',
      value: stats?.total_professeurs ?? 0,
      sub: `${stats?.total_cours ?? 0} cours · ${stats?.total_classes ?? 0} classes`,
      icon: Users,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Heures du mois',
      value: `${stats?.heures_mois_courant ?? 0} h`,
      sub: formatMoney(stats?.montant_estime_mois ?? 0),
      icon: Wallet,
      color: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Alertes non lues',
      value: stats?.alertes_non_lues ?? 0,
      sub: `${stats?.factures_en_attente ?? 0} facture(s) en attente`,
      icon: AlertTriangle,
      color: (stats?.alertes_non_lues ?? 0) > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#082552]">Tableau de bord de pilotage</h1>
          <p className="text-sm text-slate-500">
            Vue d’ensemble des présences, alertes et heures d’enseignement
          </p>
        </div>
        <Link
          to="/pointage"
          className="inline-flex items-center gap-2 rounded-xl bg-[#082552] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d336e]"
        >
          <Clock className="h-4 w-4" />
          <span>Accéder au pointage</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">{c.label}</span>
                <div className={`rounded-xl p-2.5 ${c.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold text-[#082552]">{c.value}</div>
              <div className="mt-1 text-xs text-slate-500">{c.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#082552]">Alertes récentes (Retards & Absences)</h2>
            <Link to="/alertes" className="text-sm font-medium text-[#0066b3] hover:underline inline-flex items-center gap-1">
              Voir tout <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {alertes.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">Aucune alerte non lue.</p>
          ) : (
            <div className="space-y-3">
              {alertes.map((a) => (
                <div key={a.id} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold shrink-0 ${
                      a.type === 'ABSENCE'
                        ? 'bg-rose-100 text-rose-700'
                        : a.type === 'RETARD'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {a.type}
                  </span>
                  <div className="text-sm text-slate-700 flex-1">{a.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-[#082552] mb-2">Raccourcis rapides</h2>
          <Link to="/professeurs" className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50 text-sm font-medium">
            <span className="flex items-center gap-2"><Users className="h-4 w-4 text-[#0066b3]" /> Gérer les professeurs</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
          <Link to="/cours" className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50 text-sm font-medium">
            <span className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-[#0066b3]" /> Gérer les cours</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
          <Link to="/classes" className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50 text-sm font-medium">
            <span className="flex items-center gap-2"><GraduationCap className="h-4 w-4 text-[#0066b3]" /> Classes & Étudiants</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
          <Link to="/facturation" className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:bg-slate-50 text-sm font-medium">
            <span className="flex items-center gap-2"><Wallet className="h-4 w-4 text-[#0066b3]" /> Facturation mensuelle</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
        </div>
      </div>
    </div>
  );
}
