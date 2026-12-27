import { getCurrentStudent, persistState } from "../core/state.js";
import { escapeHtml, formatRupiah, formatTanggalID, openModal, closeModal, showToast } from "../core/ui.js";

let statusFilter = "Semua";

export function renderTagihan() {
  const s = getCurrentStudent();
  const totalNominal = s.tagihan.reduce((sum, t) => sum + t.nominal, 0);
  const totalBayar = s.tagihan.reduce((sum, t) => sum + t.dibayar, 0);
  const sisa = totalNominal - totalBayar;

  const filtered = s.tagihan.filter((t) => statusFilter === "Semua" || t.status === statusFilter);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Tagihan &amp; Pembayaran</h1>
        <p class="page-subtitle">Riwayat invoice UKT, praktikum, dan Virtual Account mahasiswa</p>
      </div>
    </div>

    ${
      sisa > 0
        ? `<div class="alert alert-warning">Terdapat sisa tagihan <strong class="tabular">${formatRupiah(sisa)}</strong>. Lunasi sebelum batas akhir agar Kartu Peserta Ujian dapat dicetak.</div>`
        : ""
    }

    <div class="summary-strip cols-3">
      <div class="summary-cell"><span class="summary-label">Total Tagihan</span><span class="summary-value">${formatRupiah(totalNominal)}</span></div>
      <div class="summary-cell"><span class="summary-label">Sudah Dibayar</span><span class="summary-value" style="color:var(--success)">${formatRupiah(totalBayar)}</span></div>
      <div class="summary-cell"><span class="summary-label">Sisa Tagihan</span><span class="summary-value" style="color:${sisa > 0 ? "var(--danger)" : "var(--success)"}">${formatRupiah(sisa)}</span></div>
    </div>

    <div class="card card-flush">
      <div class="card-header">
        <h3 class="card-title">Daftar Invoice</h3>
        <select id="tagihan-filter" class="select">
          ${["Semua", "Lunas", "Cicilan", "Belum Lunas"].map((st) => `<option value="${st}" ${statusFilter === st ? "selected" : ""}>${st}</option>`).join("")}
        </select>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>No. Invoice</th><th>Keterangan</th><th class="num">Nominal</th><th class="num">Terbayar</th><th>Jatuh Tempo</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            ${filtered
              .map((t) => {
                const badge = t.status === "Lunas" ? "badge-success" : t.status === "Cicilan" ? "badge-warning" : "badge-danger";
                return `<tr>
                  <td class="mono text-muted">${escapeHtml(t.id)}</td>
                  <td><strong>${escapeHtml(t.judul)}</strong><div class="text-xs text-muted mono">VA ${escapeHtml(t.va)}</div></td>
                  <td class="num">${formatRupiah(t.nominal)}</td>
                  <td class="num">${formatRupiah(t.dibayar)}</td>
                  <td class="tabular">${formatTanggalID(t.jatuh_tempo)}</td>
                  <td><span class="badge ${badge}">${escapeHtml(t.status)}</span></td>
                  <td>
                    <button type="button" class="btn btn-sm ${t.status === "Lunas" ? "btn-outline" : "btn-primary"}" data-inv-id="${escapeHtml(t.id)}">
                      ${t.status === "Lunas" ? "Bukti" : "Bayar"}
                    </button>
                  </td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function bindTagihanEvents({ rerender }) {
  const s = getCurrentStudent();

  document.getElementById("tagihan-filter")?.addEventListener("change", (e) => {
    statusFilter = e.target.value;
    rerender();
  });

  document.querySelectorAll("[data-inv-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const inv = s.tagihan.find((t) => t.id === btn.dataset.invId);
      if (!inv) return;
      const sisa = inv.nominal - inv.dibayar;
      openModal({
        title: inv.status === "Lunas" ? `Bukti Pembayaran ${inv.id}` : `Instruksi Pembayaran ${inv.id}`,
        bodyHtml: `
          <div class="kv-list">
            <div class="kv-row"><span class="kv-key">Keterangan</span><span class="kv-val">${escapeHtml(inv.judul)}</span></div>
            <div class="kv-row"><span class="kv-key">Nomor Virtual Account</span><span class="kv-val mono">${escapeHtml(inv.va)}</span></div>
            <div class="kv-row"><span class="kv-key">Total Tagihan</span><span class="kv-val tabular">${formatRupiah(inv.nominal)}</span></div>
            <div class="kv-row"><span class="kv-key">Sisa Belum Dibayar</span><span class="kv-val tabular">${formatRupiah(sisa)}</span></div>
            <div class="kv-row"><span class="kv-key">Status</span><span class="badge ${inv.status === "Lunas" ? "badge-success" : "badge-warning"}">${escapeHtml(inv.status)}</span></div>
            ${inv.tgl_bayar ? `<div class="kv-row"><span class="kv-key">Tanggal Bayar</span><span class="kv-val tabular">${formatTanggalID(inv.tgl_bayar)}</span></div>` : ""}
          </div>
          ${sisa > 0 ? `<div class="alert alert-info mt-2" style="margin-bottom:0">Transfer ke VA di atas melalui m-Banking/ATM Mandiri atau BRI. Untuk simulasi, klik tombol konfirmasi di bawah.</div>` : ""}
        `,
        footerHtml: `
          <button type="button" class="btn btn-outline" id="copy-va-btn">Salin VA</button>
          ${sisa > 0 ? `<button type="button" class="btn btn-success" id="pay-sim-btn">Simulasi Lunasi Sekarang</button>` : ""}
        `,
      });

      document.getElementById("copy-va-btn")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(inv.va).catch(() => {});
        showToast(`VA ${inv.va} disalin.`);
      });

      document.getElementById("pay-sim-btn")?.addEventListener("click", () => {
        inv.dibayar = inv.nominal;
        inv.status = "Lunas";
        inv.tgl_bayar = new Date().toISOString().slice(0, 10);
        persistState();
        closeModal();
        showToast(`Invoice ${inv.id} berhasil dilunasi (simulasi).`);
        rerender();
      });
    });
  });
}
