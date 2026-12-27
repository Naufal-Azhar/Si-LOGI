import { ACTIVE_SEMESTER, JADWAL_PERKULIAHAN, PENGUMUMAN } from "../data/mockSiakad.js";
import { getCalendarBriefing, getCourse } from "../core/academic.js";
import { getCurrentStudent } from "../core/state.js";
import { escapeHtml, formatRupiah, formatTanggalID, renderBarChartSvg } from "../core/ui.js";

export function renderDashboard() {
  const s = getCurrentStudent();
  const activeRows = s.krs_khs.filter((r) => r.tahun_akademik === ACTIVE_SEMESTER);
  const sksAktif = activeRows.reduce((sum, r) => sum + getCourse(r.kode_matkul).sks, 0);
  const sisaTagihan = s.tagihan.reduce((sum, t) => sum + Math.max(0, t.nominal - t.dibayar), 0);
  const briefing = getCalendarBriefing().slice(0, 4);

  const activeCodes = new Set(activeRows.map((r) => r.kode_matkul));
  const jadwalPreview = JADWAL_PERKULIAHAN.filter((j) => j.kelas === s.kelas && activeCodes.has(j.kode_matkul)).slice(0, 5);

  const chartItems = s.ips_history.map((val, idx) => ({
    label: `Smt ${idx + 1}`,
    value: val,
    color: idx === s.ips_history.length - 1 ? "#0093ff" : "#344258",
  }));

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHtml(s.nama)}</h1>
        <p class="page-subtitle tabular">${escapeHtml(s.nim)} &middot; ${escapeHtml(s.prodi)} &middot; Kelas ${escapeHtml(s.kelas)} &middot; Semester ${s.semester_aktif} (${escapeHtml(s.status)})</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-outline" data-nav="jadwal_perkuliahan">Jadwal Kuliah</button>
        <button type="button" class="btn btn-primary" data-nav="kartu_hasil_studi">Hitung Target UAS</button>
      </div>
    </div>

    ${
      sisaTagihan > 0
        ? `<div class="alert alert-warning flex items-center justify-between wrap gap-2">
            <span>Terdapat sisa tagihan <strong class="tabular">${formatRupiah(sisaTagihan)}</strong>. Lunasi agar Kartu Peserta Ujian dapat dicetak.</span>
            <button type="button" class="btn btn-sm btn-outline" data-nav="tagihan">Lihat Tagihan</button>
          </div>`
        : ""
    }

    <div class="summary-strip">
      <button type="button" class="summary-cell" data-nav="transkrip_sementara">
        <span class="summary-label">IPK Sementara</span>
        <span class="summary-value">${s.ipk_sebelumnya.toFixed(2)}</span>
        <span class="summary-note">Skala 4.00 &middot; ${s.ipk_sebelumnya >= 3.51 ? "Cum Laude" : "Sangat Memuaskan"}</span>
      </button>
      <button type="button" class="summary-cell" data-nav="transkrip_sementara">
        <span class="summary-label">SKS Lulus</span>
        <span class="summary-value">${s.sks_lulus_sebelumnya}</span>
        <span class="summary-note">Dari target 144 SKS</span>
      </button>
      <button type="button" class="summary-cell" data-nav="kartu_rencana_studi">
        <span class="summary-label">SKS Semester Ini</span>
        <span class="summary-value">${sksAktif}</span>
        <span class="summary-note">${activeRows.length} mata kuliah &middot; ${escapeHtml(s.krs_status)}</span>
      </button>
      <button type="button" class="summary-cell" data-nav="tagihan">
        <span class="summary-label">Sisa Tagihan</span>
        <span class="summary-value" style="color:${sisaTagihan > 0 ? "var(--danger)" : "var(--success)"}">${formatRupiah(sisaTagihan)}</span>
        <span class="summary-note">${sisaTagihan > 0 ? "Perlu pelunasan" : "Seluruh tagihan lunas"}</span>
      </button>
    </div>

    <div class="grid grid-main-side mb-3">
      <div class="card card-flush">
        <div class="card-header">
          <div>
            <h3 class="card-title">Jadwal Kuliah — Kelas ${escapeHtml(s.kelas)}</h3>
            <p class="card-subtitle">${escapeHtml(ACTIVE_SEMESTER)} &middot; ${jadwalPreview.length} jadwal terdekat</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="jadwal_perkuliahan">Semua jadwal</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Hari</th><th>Waktu</th><th>Mata Kuliah</th><th>Ruangan</th></tr></thead>
            <tbody>
              ${jadwalPreview
                .map((j) => {
                  const c = getCourse(j.kode_matkul);
                  return `<tr>
                    <td><strong>${escapeHtml(j.hari)}</strong></td>
                    <td class="tabular text-muted">${escapeHtml(j.jam_mulai)}–${escapeHtml(j.jam_selesai)}</td>
                    <td><div class="font-bold">${escapeHtml(c.nama_matkul)}</div><div class="text-xs text-muted">${escapeHtml(j.kode_matkul)} &middot; ${escapeHtml(j.nama_dosen)}</div></td>
                    <td>${escapeHtml(j.ruangan)}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Agenda Akademik</h3>
            <p class="card-subtitle">Hitung mundur kalender semester aktif</p>
          </div>
        </div>
        <div class="row-list">
          ${briefing
            .map(
              (b) => `
            <div class="row-item">
              <div style="min-width:0">
                <div class="font-bold text-sm">${escapeHtml(b.title)}</div>
                <div class="text-xs text-muted">${formatTanggalID(b.start)}${b.end !== b.start ? ` – ${formatTanggalID(b.end)}` : ""} &middot; ${escapeHtml(b.category)}</div>
              </div>
              <span class="day-tag ${b.daysLeft <= 10 ? "urgent" : ""}">${escapeHtml(b.label)}</span>
            </div>`
            )
            .join("")}
        </div>
      </div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Tren IPS</h3>
            <p class="card-subtitle">Indeks prestasi semester 1–4</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="transkrip_sementara">Transkrip</button>
        </div>
        ${renderBarChartSvg(chartItems, { maxVal: 4.0, height: 185 })}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Pengumuman</h3>
            <p class="card-subtitle">Informasi terbaru kampus</p>
          </div>
        </div>
        <div class="row-list">
          ${PENGUMUMAN.map(
            (p) => `
            <div class="row-item" style="flex-direction:column;align-items:flex-start;gap:4px">
              <div class="flex items-center justify-between w-full gap-2">
                <span class="font-bold text-sm">${escapeHtml(p.judul)}</span>
                <span class="text-xs text-muted tabular" style="flex-shrink:0">${formatTanggalID(p.tanggal)}</span>
              </div>
              <p class="text-xs text-muted">${escapeHtml(p.isi)}</p>
            </div>`
          ).join("")}
        </div>
      </div>
    </div>
  `;
}

export function bindDashboardEvents() {}
