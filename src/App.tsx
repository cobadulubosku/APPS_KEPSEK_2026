import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Guru from "./pages/Guru";
import Siswa from "./pages/Siswa";
import Lulusan from "./pages/Lulusan";
import Laporan from "./pages/Laporan";
import Agenda from "./pages/Agenda";
import ProfilSekolah from "./pages/ProfilSekolah";
import Pengaturan from "./pages/Pengaturan";
import Login from "./pages/Login";

const ProtectedRoute = ({ children }: { children: any }) => {
  const token = localStorage.getItem("sisd_token");
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <Layout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/guru" element={<Guru />} />
                  <Route path="/siswa" element={<Siswa />} />
                  <Route path="/lulusan" element={<Lulusan />} />
                  <Route path="/laporan" element={<Laporan />} />
                  <Route path="/agenda" element={<Agenda />} />
                  <Route path="/profil-sekolah" element={<ProfilSekolah forceSchool={true} />} />
                  <Route path="/profil-guru" element={<ProfilSekolah forceTeacher={true} />} />
                  <Route path="/pengaturan" element={<Pengaturan />} />
                  <Route path="/pengumuman" element={<Navigate to="/agenda" replace />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
}
