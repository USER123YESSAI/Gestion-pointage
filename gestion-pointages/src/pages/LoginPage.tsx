import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractGraphQLError } from '../lib/format';

export function LoginPage() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const doLogin = async (targetEmail: string, targetPassword: string) => {
    setError(null);
    setSubmitting(true);
    try {
      await login(targetEmail, targetPassword);
      notify('Connexion réussie', 'success');
      navigate('/');
    } catch (err) {
      setError(extractGraphQLError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void doLogin(email, password);
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password123');
    void doLogin(demoEmail, 'password123');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f5f7]">
      <div className="h-2.5 bg-[#082552] w-full" />
      <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/logo-isi.jpg" alt="Groupe ISI" className="h-11 w-auto object-contain" />
          <span className="text-sm font-semibold text-[#082552] hidden sm:inline">
            Institut Supérieur d’Informatique
          </span>
        </div>
        <span className="text-xs font-medium text-slate-500">Portail de suivi des enseignants</span>
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg border border-slate-200">
          <div className="text-center mb-6">
            <img
              src="/logo-isi.jpg"
              alt="Groupe ISI"
              className="mx-auto h-16 w-auto object-contain mb-3"
            />
            <h1 className="text-xl font-bold text-[#082552]">Connexion à votre espace</h1>
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-[#5eb9d3]" />
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Adresse email</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="prenom.nom@isi.sn"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066b3]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mot de passe</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0066b3]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#082552] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d336e] disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              <span>{submitting ? 'Connexion...' : 'Se connecter'}</span>
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-2.5">
              <ShieldCheck className="h-4 w-4 text-[#0066b3]" />
              <span>Connexion rapide par profil</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('admin@isi.sn')}
                className="rounded-lg border border-slate-200 px-2 py-2 text-xs font-medium text-[#082552] hover:bg-[#082552]/5 hover:border-[#0066b3]"
              >
                Direction
              </button>
              <button
                type="button"
                onClick={() => fillDemo('scolarite@isi.sn')}
                className="rounded-lg border border-slate-200 px-2 py-2 text-xs font-medium text-[#082552] hover:bg-[#082552]/5 hover:border-[#0066b3]"
              >
                Scolarité
              </button>
              <button
                type="button"
                onClick={() => fillDemo('prof@isi.sn')}
                className="rounded-lg border border-slate-200 px-2 py-2 text-xs font-medium text-[#082552] hover:bg-[#082552]/5 hover:border-[#0066b3]"
              >
                Enseignant
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
