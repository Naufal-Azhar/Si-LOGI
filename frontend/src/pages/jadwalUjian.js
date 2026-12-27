import { ACTIVE_SEMESTER, JADWAL_UJIAN } from "../data/mockSiakad.js";
import { getCourse } from "../core/academic.js";
import { ICONS } from "../core/icons.js";
import { getCurrentStudent } from "../core/state.js";
import { escapeHtml, formatTanggalID, showToast } from "../core/ui.js";

let examTab = "UTS";

export function renderJadwalUjian() {
  const s = getCurrentStudent();
  const activeCodes = new Set(s.krs_khs.filter((r) => r.tahun_akademik === ACTIVE_SEMESTER).map((r) => r.kode_matkul));
  const rows = JADWAL_UJIAN.filter((u) => u.jenis === examTab && activeCodes.has(u.kode_matkul));
  const hasUnpaid = s.tagihan.some((t) => t.status !== "Lunas");

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Jadwal Ujian &amp; Kartu Peserta</h1>
        <p class="page-subtitle">${escapeHtml(ACTIVE_SEMESTER)} • Kelas ${escapeHtml(s.kelas)}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn ${hasUnpaid ? "btn-outline" : "btn-primary"}" id="btn-print-kartu-ujian" ${hasUnpaid ? "disabled" : ""}>
          ${ICONS.print} Cetak Kartu ${examTab}
        </button>
      </div>
    </div>

    ${
      hasUnpaid
        ? `<div class="alert alert-danger flex items-center justify-between wrap gap-1">
            <span>Kartu Peserta Ujian <strong>terkunci</strong> karena masih ada tagihan UKT yang belum lunas.</span>
            <button type="button" class="btn btn-sm btn-outline" data-nav="tagihan">Buka Tagihan</button>
          </div>`
        : ""
    }

    <div class="card card-flush">
      <div class="card-header">
        <div class="tabs" style="margin:0;border:0">
          <button type="button" class="tab-btn ${examTab === "UTS" ? "active" : ""}" data-exam-tab="UTS">Jadwal UTS</button>
          <button type="button" class="tab-btn ${examTab === "UAS" ? "active" : ""}" data-exam-tab="UAS">Jadwal UAS</button>
        </div>
        <span class="badge badge-neutral">${rows.length} Mata Kuliah</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Tanggal</th><th>Jam (${escapeHtml(s.kelas)})</th><th>Kode / MK</th><th>Ruang &amp; Kursi</th><th>Metode</th><th>Pengawas</th></tr></thead>
          <tbody>
            ${rows
              .map((u, idx) => {
                const c = getCourse(u.kode_matkul);
                const jam = s.kelas === "Pagi" ? u.jamPagi : u.jamMalam;
                const kursi = `${String.fromCharCode(65 + (idx % 4))}-${String((Number(s.nim.slice(-2)) + idx) % 30 + 1).padStart(2, "0")}`;
                return `<tr>
                  <td><strong>${formatTanggalID(u.tanggal)}</strong></td>
                  <td class="mono">${escapeHtml(jam)}</td>
                  <td><div class="font-bold">${escapeHtml(c.nama_matkul)}</div><div class="text-xs text-muted mono">${escapeHtml(u.kode_matkul)}</div></td>
                  <td>${escapeHtml(u.ruangan)} <span class="text-xs text-muted">&middot; Kursi ${kursi}</span></td>
                  <td class="text-sm">${escapeHtml(u.metode)}</td>
                  <td class="text-sm">${escapeHtml(u.pengawas)}</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function bindJadwalUjianEvents({ rerender }) {
  document.querySelectorAll("[data-exam-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      examTab = btn.dataset.examTab;
      rerender();
    });
  });
  document.getElementById("btn-print-kartu-ujian")?.addEventListener("click", () => {
    showToast(`Membuka pratinjau cetak Kartu ${examTab}...`);
    window.print();
  });
}
