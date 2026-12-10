import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  CalendarClock,
  CheckSquare,
  Bell,
  FileSpreadsheet,
  Settings,
  LogOut,
  Clock,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types/graphql';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, roles: ['ADMIN', 'SCOLARITE'] },
  { to: '/pointage', label: 'Pointage', icon: CheckSquare, roles: ['ADMIN', 'SCOLARITE', 'PROFESSEUR'] },
  { to: '/alertes', label: 'Alertes & Retards', icon: Bell, roles: ['ADMIN', 'SCOLARITE'] },
  { to: '/professeurs', label: 'Professeurs', icon: Users, roles: ['ADMIN', 'SCOLARITE'] },
  { to: '/cours', label: 'Cours & Modules', icon: BookOpen, roles: ['ADMIN', 'SCOLARITE'] },
  { to: '/classes', label: 'Classes & Étudiants', icon: GraduationCap, roles: ['ADMIN', 'SCOLARITE'] },
  { to: '/affectations', label: 'Affectations', icon: CalendarClock, roles: ['ADMIN', 'SCOLARITE', 'PROFESSEUR'] },
  { to: '/facturation', label: 'Facturation mensuelle', icon: FileSpreadsheet, roles: ['ADMIN', 'SCOLARITE', 'PROFESSEUR'] },
  { to: '/parametres', label: 'Paramétrage', icon: Settings, roles: ['ADMIN'] },
];

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [now, setNow] = useState(() => new Date());
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const visibleNav = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));

  return (
    <div className="min-h-screen flex bg-[#f4f5f7]">
      {/* Sidebar Desktop - Bleu Marine Groupe ISI */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col bg-[#082552] text-slate-100 shrink-0 shadow-lg">
        <div className="px-5 py-4 bg-white border-b border-slate-200 flex items-center gap-3">
          <img
            src="/logo-isi.jpg"
            alt="Groupe ISI"
            className="h-11 w-11 rounded-lg object-contain bg-white"
          />
          <div>
            <div className="font-bold text-sm text-[#082552] leading-tight">GROUPE ISI</div>
            <div className="text-xs text-[#0066b3] font-medium">Gestion des Pointages</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0066b3] text-white shadow-sm border-l-4 border-[#5eb9d3]'
                      : 'text-slate-200 hover:bg-[#0d336e] hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#0d336e]">
          <div className="mb-3 px-2">
            <div className="text-sm font-medium text-white truncate">{user?.name}</div>
            <div className="text-xs text-[#5eb9d3] font-semibold">{user?.role}</div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-[#0d336e] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 w-64 bg-[#082552] text-slate-100 flex flex-col">
            <div className="px-5 py-4 bg-white text-[#082552] flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2">
                <img src="/logo-isi.jpg" alt="Groupe ISI" className="h-8 w-8 object-contain" />
                <span className="font-bold text-sm">GROUPE ISI</span>
              </div>
              <button onClick={() => setMobileOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${
                        isActive ? 'bg-[#0066b3] text-white' : 'text-slate-200 hover:bg-[#0d336e]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#0d336e]">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-[#0d336e]"
              >
                <LogOut className="h-4 w-4" />
                <span>Déconnexion</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Bandeau supérieur bleu marine ISI */}
        <div className="no-print h-2 bg-[#082552] w-full" />
        <header className="no-print h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#082552] hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-sm text-slate-600 hidden sm:block capitalize">
              {now.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 rounded-full bg-[#082552]/5 border border-[#5eb9d3]/40 px-3.5 py-1.5 text-[#082552] text-sm font-semibold">
              <Clock className="h-4 w-4 text-[#0066b3]" />
              <span className="tabular-nums">{now.toLocaleTimeString('fr-FR')}</span>
            </div>
            <div className="hidden md:flex items-center gap-2 text-sm">
              <span className="font-medium text-[#082552]">{user?.name}</span>
              <span className="rounded-full bg-[#0066b3]/10 px-2.5 py-0.5 text-xs font-semibold text-[#0066b3]">
                {user?.role}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
