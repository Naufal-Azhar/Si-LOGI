import { useState } from 'react';
import { motion } from 'framer-motion';
import { api, setToken } from '../lib/api';
import { DEMO_ACCOUNTS } from '../lib/utils';
import { Button } from '../components/ui/Primitives';

export default function LoginPage({ onLoginSuccess }) {
  const [nim, setNim] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showDemoPicker, setShowDemoPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(nim.trim(), password);
      setToken(res.access_token);
      onLoginSuccess(res.mahasiswa);
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa NIM dan password Anda.');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (acctNim) => {
    setNim(acctNim);
    setPassword('123456');
    setError('');
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      {/* Kolom Kiri (50%): Foto Gedung ITEBA + Gradasi Biru 1:1 + Logo Putih */}
      <div className="siakad-login-hero relative lg:w-1/2 min-h-[240px] lg:min-h-screen flex flex-col justify-between p-8 lg:p-12 text-white">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center">
            <i className="las la-graduation-cap text-3xl text-white" />
          </div>
          <div>
            <div className="text-2xl font-black tracking-wide leading-none">Siakad ITEBA</div>
            <div className="text-xs text-blue-100 mt-1 font-medium">
              Sistem Informasi Akademik • Institut Teknologi Batam
            </div>
          </div>
        </div>

        <div className="my-8 lg:my-0 max-w-md space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-semibold">
            <i className="las la-robot" /> Terintegrasi CampusHelp AI Co-Pilot
          </span>
          <h1 className="text-2xl lg:text-4xl font-black leading-tight">
            Portal Akademik Terpadu &amp; Asisten Cerdas Mahasiswa
          </h1>
          <p className="text-sm text-blue-100/95 leading-relaxed">
            Pantau jadwal kuliah, KRS, KHS, transkrip, serta hitung target nilai UAS secara instan
            dengan isolasi sesi terenkripsi JWT.
          </p>
        </div>

        <div className="text-xs text-blue-100/80">
          &copy; 2026 Program Studi Teknik Komputer — Institut Teknologi Batam
        </div>
      </div>

      {/* Kolom Kanan (50%): Form Login Putih #ffffff */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-white">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-md space-y-6"
        >
          <div className="space-y-1">
            <h2 className="text-2xl font-black text-slate-800">Masuk ke Akun Anda</h2>
            <p className="text-sm text-slate-500">
              Silakan masukkan NIM / NIP / Email dan kata sandi SIAKAD.
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
              <i className="las la-exclamation-triangle text-lg shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                NIM / NIP / Email
              </label>
              <div className="relative">
                <i className="las la-user absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400" />
                <input
                  type="text"
                  required
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  placeholder="Contoh: 2421001"
                  className="w-full h-11 pl-10 pr-4 rounded-lg border border-slate-300 text-sm text-slate-800 focus:outline-none focus:border-[#275bb9] focus:ring-2 focus:ring-[#275bb9]/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                Password
              </label>
              <div className="relative">
                <i className="las la-lock absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full h-11 pl-10 pr-11 rounded-lg border border-slate-300 text-sm text-slate-800 focus:outline-none focus:border-[#275bb9] focus:ring-2 focus:ring-[#275bb9]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Lihat password"
                >
                  <i className={`las text-xl ${showPw ? 'la-eye-slash' : 'la-eye'}`} />
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 text-sm font-bold bg-[#275bb9] hover:bg-[#204c9c]"
            >
              {loading ? (
                <>
                  <i className="las la-spinner la-spin text-lg" /> Memverifikasi...
                </>
              ) : (
                <>Masuk</>
              )}
            </Button>
          </form>

          {/* Klik Isi Cepat Akun Demo */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowDemoPicker(!showDemoPicker)}
              className="w-full text-xs font-bold text-[#275bb9] hover:underline flex items-center justify-center gap-1.5 py-1.5 cursor-pointer"
            >
              <i className="las la-magic text-sm" />
              Klik Isi Cepat Akun Demo (Password: 123456)
              <i className={`las ${showDemoPicker ? 'la-angle-up' : 'la-angle-down'}`} />
            </button>

            {showDemoPicker && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.nim}
                    type="button"
                    onClick={() => quickFill(acct.nim)}
                    className="text-left rounded-lg border border-slate-200 hover:border-[#275bb9] hover:bg-blue-50/60 px-3 py-2 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-bold text-slate-800">
                      {acct.nim} — {acct.nama}
                    </div>
                    <div className="text-[11px] text-slate-500">{acct.desc}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
