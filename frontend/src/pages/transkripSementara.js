import { GRADE_SCALE } from "../data/mockSiakad.js";
import { calculateIpkSummary, getCourse } from "../core/academic.js";
import { ICONS } from "../core/icons.js";
import { getCurrentStudent } from "../core/state.js";
import { escapeHtml, renderBarChartSvg } from "../core/ui.js";

let queryText = "";

export function renderTranskripSementara() {
  const s = getCurrentStudent();
  const summary = calculateIpkSummary(s.krs_khs);
  const rows = summary.completed.filter((r) => {
    const c = getCourse(r.kode_matkul);
    return !queryText || r.kode_matkul.toLowerCase().includes(queryText) || c.nama_matkul.toLowerCase().includes(queryText);
  });

  const gradeCounts = GRADE_SCALE.map((g) => ({
    label: g.grade,
    value: summary.completed.filter((r) => r.nilai_huruf === g.grade).length,
    color: g.bobot >= 3.5 ? "#0093ff" : g.bobot >= 3.0 ? "#275bb9" : "#64748b",
  }));

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Transkrip Sementara</h1>
        <p class="page-subtitle">Riwayat nilai mata kuliah yang telah selesai (${escapeHtml(s.nama)} — ${escapeHtml(s.nim)})</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-outline" id="btn-print-transkrip">${ICONS.print} Cetak Transkrip</button>
      </div>
    </div>

    <div class="summary-strip">
      <div class="summary-cell"><span class="summary-label">IPK (Riwayat Tampil)</span><span class="summary-value">${summary.ipk.toFixed(2)}</span><span class="summary-note">Profil: ${s.ipk_sebelumnya.toFixed(2)}</span></div>
      <div class="summary-cell"><span class="summary-label">SKS Tercatat</span><span class="summary-value">${summary.totalSks}</span><span class="summary-note">Total profil: ${s.sks_lulus_sebelumnya} SKS</span></div>
      <div class="summary-cell"><span class="summary-label">Total Bobot Mutu</span><span class="summary-value">${summary.totalMutu.toFixed(2)}</span><span class="summary-note">${summary.completed.length} mata kuliah selesai</span></div>
      <div class="summary-cell"><span class="summary-label">Predikat Sementara</span><span class="summary-value" style="font-size:18px;padding-top:4px">${escapeHtml(summary.predikat)}</span></div>
    </div>

    <div class="card mb-3">
      <div class="card-header">
        <div><h3 class="card-title">Distribusi Nilai Huruf</h3><p class="card-subtitle">Jumlah mata kuliah berdasarkan huruf mutu</p></div>
      </div>
      ${renderBarChartSvg(gradeCounts, { maxVal: Math.max(3, ...gradeCounts.map((x) => x.value)), height: 165, formatVal: (v) => String(Math.round(v)) })}
    </div>

    <div class="card card-flush">
      <div class="card-header">
        <h3 class="card-title">Daftar Nilai Selesai</h3>
        <input type="search" id="transkrip-search" class="input input-inline" placeholder="Cari kode atau mata kuliah..." value="${escapeHtml(queryText)}" />
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Kode</th><th>Mata Kuliah</th><th>Semester</th><th class="num">SKS</th><th class="num">Tugas</th><th class="num">UTS</th><th class="num">UAS</th><th class="num">Huruf</th><th class="num">Mutu</th></tr></thead>
          <tbody>
            ${rows
              .map((r) => {
                const c = getCourse(r.kode_matkul);
                return `<tr>
                  <td class="mono text-muted">${escapeHtml(r.kode_matkul)}</td>
                  <td><strong>${escapeHtml(c.nama_matkul)}</strong></td>
                  <td class="text-sm text-muted">${escapeHtml(r.tahun_akademik)}</td>
                  <td class="num">${c.sks}</td>
                  <td class="num">${r.nilai_tugas}</td>
                  <td class="num">${r.nilai_uts}</td>
                  <td class="num">${r.nilai_uas}</td>
                  <td class="num"><strong>${escapeHtml(r.nilai_huruf)}</strong></td>
                  <td class="num">${(c.sks * r.bobot_mutu).toFixed(1)}</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function bindTranskripEvents({ rerender }) {
  document.getElementById("transkrip-search")?.addEventListener("input", (e) => {
    queryText = e.target.value.toLowerCase();
    const pos = e.target.selectionStart;
    rerender();
    const inp = document.getElementById("transkrip-search");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(pos, pos);
    }
  });
  document.getElementById("btn-print-transkrip")?.addEventListener("click", () => window.print());
}
