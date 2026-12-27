import { state, getCurrentStudent, persistState } from "../core/state.js";
import { escapeHtml, formatTanggalID, initials, showToast } from "../core/ui.js";

export function renderBimbinganAkademik() {
  const s = getCurrentStudent();
  const pa = s.dosen_pa;
  const logs = state.bimbingan.filter((b) => b.nim === s.nim);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Bimbingan Akademik</h1>
        <p class="page-subtitle">Konsultasi KRS, evaluasi IPK, dan perencanaan studi bersama Dosen PA</p>
      </div>
    </div>

    <div class="grid grid-main-side mb-3">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Ajukan Bimbingan Baru</h3>
        </div>
        <form id="bimbingan-form" class="list-stack">
          <div class="form-grid">
            <div class="field">
              <label for="bm-kategori">Kategori</label>
              <select id="bm-kategori" class="select">
                <option>KRS</option>
                <option>Nilai / IPK</option>
                <option>Kerja Praktik / TA</option>
                <option>Pengajuan Cuti</option>
                <option>Lainnya</option>
              </select>
            </div>
            <div class="field">
              <label for="bm-tanggal">Tanggal Rencana</label>
              <input id="bm-tanggal" type="date" class="input" value="${new Date().toISOString().slice(0, 10)}" required />
            </div>
          </div>
          <div class="field">
            <label for="bm-topik">Topik / Catatan Mahasiswa</label>
            <textarea id="bm-topik" class="textarea" placeholder="Jelaskan hal yang ingin dikonsultasikan dengan Dosen PA..." required></textarea>
          </div>
          <div class="flex justify-between items-center wrap gap-1">
            <span class="text-xs text-muted">Status awal: Menunggu tanggapan PA.</span>
            <button type="submit" class="btn btn-primary">Kirim Pengajuan</button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Profil Dosen PA</h3></div>
        <div class="flex items-center gap-2 mb-2">
          <div class="avatar" style="width:48px;height:48px;font-size:16px">${escapeHtml(initials(pa.nama))}</div>
          <div>
            <div class="font-bold">${escapeHtml(pa.nama)}</div>
            <div class="text-xs text-muted mono">NIDN ${escapeHtml(pa.nidn)}</div>
          </div>
        </div>
        <div class="kv-list mt-2">
          <div class="kv-row"><span class="kv-key">Ruangan</span><span class="kv-val">${escapeHtml(pa.ruang)}</span></div>
          <div class="kv-row"><span class="kv-key">Jadwal</span><span class="kv-val">${escapeHtml(pa.jadwal)}</span></div>
          <div class="kv-row"><span class="kv-key">Email</span><span class="kv-val mono">${escapeHtml(pa.email)}</span></div>
        </div>
      </div>
    </div>

    <div class="card card-flush">
      <div class="card-header"><h3 class="card-title">Riwayat Log Bimbingan (${logs.length})</h3></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Tanggal</th><th>Kategori</th><th>Topik Mahasiswa</th><th>Catatan Dosen PA</th><th>Status</th></tr></thead>
          <tbody>
            ${
              logs.length
                ? logs
                    .map((b) => {
                      const cls = b.status === "Selesai" ? "badge-success" : b.status === "Disetujui" ? "badge-primary" : "badge-warning";
                      return `<tr>
                        <td class="mono">${escapeHtml(b.id)}</td>
                        <td>${formatTanggalID(b.tanggal)}</td>
                        <td><span class="badge badge-neutral">${escapeHtml(b.kategori)}</span></td>
                        <td>${escapeHtml(b.topik)}</td>
                        <td class="text-sm text-muted">${escapeHtml(b.catatan_pa || "-")}</td>
                        <td><span class="badge ${cls}">${escapeHtml(b.status)}</span></td>
                      </tr>`;
                    })
                    .join("")
                : `<tr><td colspan="6" class="text-muted" style="text-align:center;padding:24px">Belum ada riwayat bimbingan.</td></tr>`
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function bindBimbinganEvents({ rerender }) {
  document.getElementById("bimbingan-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const s = getCurrentStudent();
    state.bimbingan.unshift({
      id: `BM-${String(state.bimbingan.length + 1).padStart(3, "0")}`,
      nim: s.nim,
      tanggal: document.getElementById("bm-tanggal").value,
      kategori: document.getElementById("bm-kategori").value,
      topik: document.getElementById("bm-topik").value.trim(),
      catatan_pa: "Menunggu tanggapan Dosen PA.",
      status: "Menunggu",
    });
    persistState();
    showToast("Pengajuan bimbingan akademik terkirim.");
    rerender();
  });
}
