import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { api } from '../lib/api';
import { cn, formatScore, formatTanggalId, gradeBadgeClass } from '../lib/utils';
import { Badge, Button, Card } from '../components/ui/Primitives';

const STATIC_MENUS = {
  biodata: {
    title: 'Biodata Mahasiswa',
    icon: 'la-newspaper',
    text: 'Data identitas pribadi dan kontak darurat dikelola langsung melalui Bagian Administrasi Akademik ITEBA.',
  },
  tagihan: {
    title: 'Tagihan Keuangan',
    icon: 'la-money-bill',
    text: 'Status pembayaran UKT dan biaya administrasi semester Ganjil 2026/2027 Anda berstatus Lunas.',
  },
  bimbingan_akademik: {
    title: 'Bimbingan Akademik',
    icon: 'la-hand-holding-heart',
    text: 'Jadwalkan konsultasi rencana studi dan progres kelulusan langsung bersama Dosen Wali melalui layanan kampus.',
  },
  pengajuan_cuti: {
    title: 'Pengajuan Cuti Akademik',
    icon: 'la-pause',
    text: 'Permohonan cuti kuliah sementara hanya dapat diajukan paling lambat dua minggu sebelum pelaksanaan UTS.',
  },
  aspirasi: {
    title: 'Kotak Aspirasi Mahasiswa',
    icon: 'la-lightbulb',
    text: 'Salurkan saran fasilitas, praktikum, dan layanan kampus melalui kanal aspirasi resmi BEM & Kemahasiswaan ITEBA.',
  },
  office_365: {
    title: 'Microsoft Office 365',
    icon: 'la-windows',
    text: 'Akun email institusi @iteba.ac.id Anda aktif untuk mengakses lisensi Microsoft 365, OneDrive, dan Teams.',
  },
};

const LAYANAN_DOCS = [
  { name: 'Formulir Pengajuan Surat Aktif Kuliah (PDF)', code: 'FRM-AKD-01' },
  { name: 'Pedoman Akademik ITEBA 2026/2027 (PDF)', code: 'PED-AKD-26' },
  { name: 'Kalender Akademik Ganjil 2026/2027 (PDF)', code: 'KAL-GANJIL' },
  { name: 'Formulir Pengajuan Kerja Praktik / Skripsi (PDF)', code: 'FRM-KP-04' },
];

function LoadingState() {
  return (
    <Card className="p-10 text-center text-sm text-slate-500">
      <i className="las la-spinner la-spin text-2xl text-[#275bb9] mb-2 block" />
      Memuat data dari server SIAKAD...
    </Card>
  );
}

function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
      <div>
        <h1 className="text-xl font-black text-slate-800">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function useAutoScrollHighlight(highlightRowId, deps) {
  const rowRefs = useRef({});
  useEffect(() => {
    if (!highlightRowId) return;
    const el = rowRefs.current[highlightRowId];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightRowId, deps]);
  return rowRefs;
}

export default function MenuViews({
  activeMenu,
  mahasiswa,
  privacyMode,
  highlightRowId,
  briefingData,
  onNavigate,
  onAskAI,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [khsSemester, setKhsSemester] = useState(mahasiswa?.semester || null);
  const [selectedDoc, setSelectedDoc] = useState(LAYANAN_DOCS[0].code);

  useEffect(() => {
    setKhsSemester(mahasiswa?.semester || null);
  }, [mahasiswa?.semester]);

  useEffect(() => {
    if (!['dashboard', 'jadwal_perkuliahan', 'krs', 'transkrip', 'kartu_hasil_studi', 'jadwal_ujian'].includes(activeMenu)) {
      setData(null);
      setErr('');
      return;
    }

    let alive = true;
    setLoading(true);
    setErr('');

    const req =
      activeMenu === 'dashboard'
        ? Promise.all([api.me(), api.jadwal()]).then(([me, jadwal]) => ({ me, jadwal }))
        : activeMenu === 'jadwal_perkuliahan'
          ? api.jadwal()
          : activeMenu === 'krs'
            ? api.krs()
            : activeMenu === 'transkrip'
              ? api.transkrip()
              : activeMenu === 'kartu_hasil_studi'
                ? api.khs(khsSemester)
                : api.ujian();

    req
      .then((res) => {
        if (alive) setData(res);
      })
      .catch((e) => {
        if (alive) setErr(e.message || 'Gagal memuat data.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [activeMenu, khsSemester]);

  const rowRefs = useAutoScrollHighlight(highlightRowId, data);

  if (activeMenu === 'layanan_akademik') {
    return (
      <div>
        <PageHeader
          title="Layanan Akademik"
          subtitle="Pilih template dokumen resmi untuk diunduh (simulasi statis ringan)."
        />
        <Card className="p-5 max-w-2xl space-y-4">
          <p className="text-sm text-slate-600">
            Silakan pilih jenis layanan atau dokumen PDF akademik dari dropdown di bawah ini.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={selectedDoc}
              onChange={(e) => setSelectedDoc(e.target.value)}
              className="flex-1 h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-800 focus:outline-none focus:border-[#275bb9]"
            >
              {LAYANAN_DOCS.map((doc) => (
                <option key={doc.code} value={doc.code}>
                  {doc.name}
                </option>
              ))}
            </select>
            <Button
              onClick={() =>
                onAskAI(`Tolong jelaskan isi ringkas dokumen ${LAYANAN_DOCS.find((d) => d.code === selectedDoc)?.name}`)
              }
            >
              <i className="las la-file-pdf text-lg" /> Tanya Ringkasan PDF
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (STATIC_MENUS[activeMenu]) {
    const info = STATIC_MENUS[activeMenu];
    return (
      <div>
        <PageHeader title={info.title} />
        <Card className="p-6 max-w-2xl flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#275bb9] flex items-center justify-center shrink-0">
            <i className={`las ${info.icon} text-2xl`} />
          </div>
          <p className="text-sm text-slate-700 leading-relaxed pt-1">{info.text}</p>
        </Card>
      </div>
    );
  }

  if (loading) return <LoadingState />;
  if (err) {
    return (
      <Card className="p-6 border-rose-200 bg-rose-50 text-sm text-rose-700">
        <i className="las la-exclamation-circle mr-2" />
        {err}
      </Card>
    );
  }
  if (!data) return null;

  if (activeMenu === 'dashboard') {
    const mhs = data.me?.mahasiswa || mahasiswa;
    const summary = data.me?.summary || {};
    const jadwalItems = data.jadwal?.items || [];

    const stats = [
      { label: 'IPK Kumulatif', value: Number(mhs?.ipk ?? 0).toFixed(2), icon: 'la-award', color: 'text-[#275bb9] bg-blue-50', blur: true },
      { label: 'Total SKS Lulus', value: `${mhs?.total_sks_lulus ?? 0} SKS`, icon: 'la-layer-group', color: 'text-emerald-700 bg-emerald-50', blur: false },
      { label: 'IPS Semester Lalu', value: Number(mhs?.ips_lalu ?? 0).toFixed(2), icon: 'la-chart-line', color: 'text-indigo-700 bg-indigo-50', blur: true },
      { label: 'Jatah SKS Maks', value: `${mhs?.jatah_sks_maks ?? 0} SKS`, icon: 'la-clipboard-list', color: 'text-amber-700 bg-amber-50', blur: false },
    ];

    return (
      <div className="space-y-5">
        <PageHeader
          title={`Selamat Datang, ${mhs?.nama || ''}`}
          subtitle={`Dosen Wali: ${mhs?.dosen_wali || '-'} • Semester ${mhs?.semester} • Kelas ${mhs?.kelas}`}
          action={
            <Button size="sm" onClick={() => onAskAI('Ekspor jadwal kuliah saya ke .ics')}>
              <i className="las la-calendar-plus text-base" /> Ekspor Jadwal .ics
            </Button>
          }
        />

        {briefingData && (
          <Card className="p-4 border-blue-200 bg-gradient-to-r from-blue-50 via-white to-indigo-50">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#27358b]">
                  <i className="las la-robot text-base text-[#275bb9]" />
                  Briefing AI — {briefingData.phase}
                </div>
                <div className="text-xs text-slate-700 copilot-markdown">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{briefingData.message || ''}</ReactMarkdown>
                </div>
              </div>
              {briefingData.suggested_prompt && (
                <Button
                  size="sm"
                  onClick={() => onAskAI(briefingData.suggested_prompt)}
                  className="shrink-0"
                >
                  <i className="las la-calculator" /> {briefingData.suggested_prompt}
                </Button>
              )}
            </div>
          </Card>
        )}

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {stats.map((s) => (
            <Card key={s.label} className="p-4 flex items-center gap-3.5">
              <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center shrink-0', s.color)}>
                <i className={cn('las text-2xl', s.icon)} />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  {s.label}
                </div>
                <div className={cn('text-xl font-black text-slate-800', s.blur && privacyMode && 'privacy-blur')}>
                  {s.value}
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">
              Jadwal Semester Aktif ({summary.jumlah_matkul_aktif ?? jadwalItems.length} MK • {summary.total_sks_aktif ?? 0} SKS)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('jadwal_perkuliahan')}
              className="text-xs font-bold text-[#275bb9] hover:underline cursor-pointer"
            >
              Lihat Semua &rarr;
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-2.5">Hari &amp; Jam</th>
                  <th className="px-4 py-2.5">Kode</th>
                  <th className="px-4 py-2.5">Mata Kuliah</th>
                  <th className="px-4 py-2.5">Ruangan</th>
                  <th className="px-4 py-2.5">Aksi Co-Pilot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jadwalItems.map((item) => (
                  <tr key={item.kode_matkul} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-semibold text-slate-700 whitespace-nowrap">
                      {item.hari}, {item.jam_mulai}–{item.jam_selesai}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[#275bb9] font-bold">{item.kode_matkul}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-800">{item.nama_matkul}</td>
                    <td className="px-4 py-2.5 text-slate-600">{item.ruangan}</td>
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => onAskAI(`Hitung target minimal UAS ${item.nama_matkul}`)}
                        className="text-[11px] font-bold text-[#275bb9] hover:underline cursor-pointer"
                      >
                        Target UAS
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  }

  if (activeMenu === 'jadwal_perkuliahan') {
    const items = data.items || [];
    return (
      <div>
        <PageHeader
          title="Jadwal Perkuliahan"
          subtitle={`Semester ${data.semester} • Kelas ${data.kelas}`}
          action={
            <Button size="sm" onClick={() => onAskAI('Ekspor jadwal kuliah saya ke .ics')}>
              <i className="las la-download text-base" /> Buat File .ics
            </Button>
          }
        />
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">Hari</th>
                  <th className="px-4 py-3">Jam</th>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Mata Kuliah</th>
                  <th className="px-4 py-3 text-center">SKS</th>
                  <th className="px-4 py-3">Dosen</th>
                  <th className="px-4 py-3">Ruangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => {
                  const isHi = highlightRowId === item.kode_matkul;
                  return (
                    <tr
                      key={item.kode_matkul}
                      ref={(el) => { rowRefs.current[item.kode_matkul] = el; }}
                      className={cn('transition-colors', isHi ? 'row-highlight-pulse' : 'hover:bg-slate-50')}
                    >
                      <td className="px-4 py-3 font-bold text-slate-800">{item.hari}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">{item.jam_mulai}–{item.jam_selesai}</td>
                      <td className="px-4 py-3 font-mono font-bold text-[#275bb9]">{item.kode_matkul}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{item.nama_matkul}</td>
                      <td className="px-4 py-3 text-center">{item.sks}</td>
                      <td className="px-4 py-3 text-slate-600">{item.dosen}</td>
                      <td className="px-4 py-3">
                        <Badge className="bg-slate-100 text-slate-700">{item.ruangan}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  }

  if (activeMenu === 'krs') {
    const items = data.items || [];
    return (
      <div>
        <PageHeader
          title="Kartu Rencana Studi (KRS)"
          subtitle={`Semester ${data.semester} • Total Diambil: ${data.total_sks_diambil} / ${data.jatah_sks_maks} SKS`}
        />
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">No</th>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Mata Kuliah</th>
                  <th className="px-4 py-3 text-center">SKS</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">Dosen Pengampu</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, idx) => (
                  <tr key={item.kode_matkul} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-3 font-mono font-bold text-[#275bb9]">{item.kode_matkul}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{item.nama_matkul}</td>
                    <td className="px-4 py-3 text-center font-bold">{item.sks}</td>
                    <td className="px-4 py-3">{item.kelas}</td>
                    <td className="px-4 py-3 text-slate-600">{item.dosen}</td>
                    <td className="px-4 py-3">
                      <Badge className="bg-emerald-100 text-emerald-800">Disetujui</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  }

  if (activeMenu === 'transkrip') {
    const items = data.items || [];
    return (
      <div>
        <PageHeader
          title="Transkrip Sementara"
          subtitle={`Total SKS Lulus: ${data.total_sks_lulus} SKS`}
          action={
            <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-bold text-[#27358b]">
              IPK: <span className={cn(privacyMode && 'privacy-blur')}>{Number(data.ipk ?? 0).toFixed(2)}</span>
            </div>
          }
        />
        <Card className="overflow-hidden">
          {items.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Belum ada mata kuliah selesai (semester pertama berjalan).
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Sem</th>
                    <th className="px-4 py-3">Kode</th>
                    <th className="px-4 py-3">Mata Kuliah</th>
                    <th className="px-4 py-3 text-center">SKS</th>
                    <th className="px-4 py-3 text-center">Nilai Akhir</th>
                    <th className="px-4 py-3 text-center">Huruf Mutu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={`${item.semester}-${item.kode_matkul}`} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-500">Sem {item.semester}</td>
                      <td className="px-4 py-2.5 font-mono font-bold text-[#275bb9]">{item.kode_matkul}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">{item.nama_matkul}</td>
                      <td className="px-4 py-2.5 text-center">{item.sks}</td>
                      <td className={cn('px-4 py-2.5 text-center font-semibold', privacyMode && 'privacy-blur')}>
                        {formatScore(item.nilai_akhir)}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Badge className={cn(gradeBadgeClass(item.huruf_mutu), privacyMode && 'privacy-blur')}>
                          {item.huruf_mutu}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    );
  }

  if (activeMenu === 'kartu_hasil_studi') {
    const items = data.items || [];
    const sems = data.available_semesters || [mahasiswa?.semester];
    return (
      <div>
        <PageHeader
          title="Kartu Hasil Studi (KHS)"
          subtitle="Rincian komponen Tugas (30%), UTS (30%), dan UAS (40%). Baris berkedip otomatis saat dibahas AI Co-Pilot."
          action={
            <select
              value={khsSemester || ''}
              onChange={(e) => setKhsSemester(Number(e.target.value))}
              className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700"
            >
              {sems.map((s) => (
                <option key={s} value={s}>
                  Semester {s} {s === mahasiswa?.semester ? '(Aktif)' : ''}
                </option>
              ))}
            </select>
          }
        />
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Mata Kuliah</th>
                  <th className="px-4 py-3 text-center">SKS</th>
                  <th className="px-4 py-3 text-center">Tugas (30%)</th>
                  <th className="px-4 py-3 text-center">UTS (30%)</th>
                  <th className="px-4 py-3 text-center">UAS (40%)</th>
                  <th className="px-4 py-3 text-center">Akhir</th>
                  <th className="px-4 py-3 text-center">Mutu</th>
                  <th className="px-4 py-3 text-right">Co-Pilot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => {
                  const isHi = highlightRowId === item.kode_matkul;
                  const uasPending = item.nilai_uas === null || item.nilai_uas === undefined;
                  return (
                    <tr
                      key={item.kode_matkul}
                      ref={(el) => { rowRefs.current[item.kode_matkul] = el; }}
                      className={cn('transition-colors', isHi ? 'row-highlight-pulse' : 'hover:bg-slate-50')}
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#275bb9]">{item.kode_matkul}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{item.nama_matkul}</td>
                      <td className="px-4 py-3 text-center">{item.sks}</td>
                      <td className={cn('px-4 py-3 text-center font-semibold', privacyMode && 'privacy-blur')}>
                        {formatScore(item.nilai_tugas)}
                      </td>
                      <td className={cn('px-4 py-3 text-center font-semibold', privacyMode && 'privacy-blur')}>
                        {formatScore(item.nilai_uts)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {uasPending ? (
                          <Badge className="bg-amber-50 text-amber-700 border border-amber-200">
                            Belum Keluar
                          </Badge>
                        ) : (
                          <span className={cn('font-semibold', privacyMode && 'privacy-blur')}>
                            {formatScore(item.nilai_uas)}
                          </span>
                        )}
                      </td>
                      <td className={cn('px-4 py-3 text-center font-bold', privacyMode && 'privacy-blur')}>
                        {formatScore(item.nilai_akhir)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {item.huruf_mutu ? (
                          <Badge className={cn(gradeBadgeClass(item.huruf_mutu), privacyMode && 'privacy-blur')}>
                            {item.huruf_mutu}
                          </Badge>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {uasPending ? (
                          <button
                            type="button"
                            onClick={() => onAskAI(`Hitung target minimal UAS ${item.kode_matkul}`)}
                            className="text-[11px] font-bold text-[#275bb9] hover:underline cursor-pointer whitespace-nowrap"
                          >
                            Hitung Target
                          </button>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  }

  const ujianItems = data.items || [];
  return (
    <div>
      <PageHeader
        title="Jadwal Ujian Akhir Semester (UAS)"
        subtitle={`Semester ${data.semester} • Kelas ${data.kelas}`}
        action={
          <Button size="sm" onClick={() => onAskAI('Ekspor jadwal kuliah saya ke .ics')}>
            <i className="las la-calendar-plus text-base" /> Simpan ke Kalender HP
          </Button>
        }
      />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Tanggal UAS</th>
                <th className="px-4 py-3">Jam</th>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Mata Kuliah</th>
                <th className="px-4 py-3">Ruangan</th>
                <th className="px-4 py-3">Dosen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ujianItems.map((item) => {
                const isHi = highlightRowId === item.kode_matkul;
                return (
                  <tr
                    key={item.kode_matkul}
                    ref={(el) => { rowRefs.current[item.kode_matkul] = el; }}
                    className={cn('transition-colors', isHi ? 'row-highlight-pulse' : 'hover:bg-slate-50')}
                  >
                    <td className="px-4 py-3 font-bold text-slate-800 whitespace-nowrap">
                      {formatTanggalId(item.tanggal_uas)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {item.jam_mulai}–{item.jam_selesai}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-[#275bb9]">{item.kode_matkul}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{item.nama_matkul}</td>
                    <td className="px-4 py-3">
                      <Badge className="bg-blue-50 text-[#275bb9]">{item.ruangan}</Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.dosen}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
