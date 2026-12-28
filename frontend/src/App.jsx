import { useCallback, useEffect, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from './lib/api';
import LoginPage from './pages/LoginPage';
import DashboardShell from './pages/DashboardShell';

export default function App() {
  const [mahasiswa, setMahasiswa] = useState(null);
  const [booting, setBooting] = useState(true);

  const handleLogout = useCallback(() => {
    setToken('');
    setMahasiswa(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(handleLogout);
    const token = getToken();
    if (!token) {
      setBooting(false);
      return;
    }
    api
      .me()
      .then((res) => setMahasiswa(res.mahasiswa))
      .catch(() => handleLogout())
      .finally(() => setBooting(false));
  }, [handleLogout]);

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f6f9] text-slate-600 text-sm">
        <div className="flex flex-col items-center gap-3">
          <i className="las la-spinner la-spin text-3xl text-[#275bb9]" />
          <span className="font-semibold">Memuat Portal Siakad ITEBA...</span>
        </div>
      </div>
    );
  }

  if (!mahasiswa) {
    return <LoginPage onLoginSuccess={(mhs) => setMahasiswa(mhs)} />;
  }

  return <DashboardShell mahasiswa={mahasiswa} onLogout={handleLogout} />;
}
