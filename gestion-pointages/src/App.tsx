import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PointagePage } from './pages/PointagePage';
import { AlertesPage } from './pages/AlertesPage';
import { ProfesseursPage } from './pages/ProfesseursPage';
import { CoursPage } from './pages/CoursPage';
import { ClassesPage } from './pages/ClassesPage';
import { AffectationsPage } from './pages/AffectationsPage';
import { FacturationPage } from './pages/FacturationPage';
import { ParametresPage } from './pages/ParametresPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'SCOLARITE']} />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/alertes" element={<AlertesPage />} />
              <Route path="/professeurs" element={<ProfesseursPage />} />
              <Route path="/cours" element={<CoursPage />} />
              <Route path="/classes" element={<ClassesPage />} />
            </Route>

            <Route path="/pointage" element={<PointagePage />} />
            <Route path="/affectations" element={<AffectationsPage />} />
            <Route path="/facturation" element={<FacturationPage />} />

            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/parametres" element={<ParametresPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
