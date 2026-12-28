export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function formatScore(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return '-';
  return Number(val).toFixed(2).replace(/\.00$/, '');
}

export function formatTanggalId(isoDate) {
  if (!isoDate || isoDate === '-') return '-';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  const bulan = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const mIdx = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${bulan[mIdx] || parts[1]} ${parts[0]}`;
}

export function gradeBadgeClass(huruf) {
  if (!huruf) return 'bg-slate-100 text-slate-500';
  if (huruf === 'A') return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
  if (huruf === 'B+' || huruf === 'B') return 'bg-blue-100 text-blue-800 border border-blue-200';
  if (huruf === 'C+' || huruf === 'C') return 'bg-amber-100 text-amber-800 border border-amber-200';
  return 'bg-rose-100 text-rose-800 border border-rose-200';
}

export const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'la-tachometer-alt', group: 'active' },
  { id: 'jadwal_perkuliahan', label: 'Jadwal Perkuliahan', icon: 'la-calendar', group: 'active' },
  { id: 'krs', label: 'Kartu Rencana Studi', icon: 'la-tag', group: 'active' },
  { id: 'transkrip', label: 'Transkrip Sementara', icon: 'la-chart-bar', group: 'active' },
  { id: 'kartu_hasil_studi', label: 'Kartu Hasil Studi', icon: 'la-tablet', group: 'active' },
  { id: 'jadwal_ujian', label: 'Jadwal Ujian', icon: 'la-calendar-alt', group: 'active' },
  { id: 'biodata', label: 'Biodata', icon: 'la-newspaper', group: 'static' },
  { id: 'tagihan', label: 'Tagihan', icon: 'la-money-bill', group: 'static' },
  { id: 'bimbingan_akademik', label: 'Bimbingan Akademik', icon: 'la-hand-holding-heart', group: 'static' },
  { id: 'pengajuan_cuti', label: 'Pengajuan Cuti', icon: 'la-pause', group: 'static' },
  { id: 'layanan_akademik', label: 'Layanan Akademik', icon: 'la-ticket-alt', group: 'static' },
  { id: 'aspirasi', label: 'Aspirasi', icon: 'la-lightbulb', group: 'static' },
  { id: 'office_365', label: 'Office 365', icon: 'la-windows', group: 'static' },
];

export const VALID_SLUGS = new Set(MENU_ITEMS.map((m) => m.id));

export const DEMO_ACCOUNTS = [
  { nim: '2421001', nama: 'Budi Santoso', desc: 'Pagi • Sem 5 • IPK Tinggi' },
  { nim: '2421002', nama: 'Rina Wijaya', desc: 'Malam • Sem 5 • Nilai Mepet' },
  { nim: '2521003', nama: 'Andi Pratama', desc: 'Pagi • Sem 3 • Reguler' },
  { nim: '2321004', nama: 'Siti Lestari', desc: 'Malam • Sem 7 • 118 SKS (KP)' },
  { nim: '2621005', nama: 'Doni Saputra', desc: 'Pagi • Sem 1 • Maba' },
  { nim: '9999999', nama: 'Akun Uji Dosen', desc: 'Pagi • Sem 5 • Demo Penguji' },
];

export const QUICK_DEMO_PROMPTS = [
  {
    label: 'Hitung UAS AI',
    prompt: 'Hitung target minimal UAS Kecerdasan Buatan',
    icon: 'la-calculator',
  },
  {
    label: 'Fase Kalender',
    prompt: 'Apa fase kalender akademik saat ini?',
    icon: 'la-calendar-check',
  },
  {
    label: 'Ekspor .ics',
    prompt: 'Ekspor jadwal kuliah saya ke .ics',
    icon: 'la-download',
  },
  {
    label: 'Tes Luar Kampus',
    prompt: 'Tolong kasih resep nasi goreng kampung yang enak',
    icon: 'la-shield-alt',
  },
];
