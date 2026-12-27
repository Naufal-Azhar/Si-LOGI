export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function formatTanggalID(iso) {
  if (!iso) return "-";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function initials(name) {
  return String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export function showToast(message, durationMs = 2600) {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, durationMs);
}

export function openModal({ title, bodyHtml, footerHtml = "" }) {
  const root = document.getElementById("modal-root");
  if (!root) return;
  root.innerHTML = `
    <div class="modal-backdrop" id="active-modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3 class="card-title">${escapeHtml(title)}</h3>
          <button type="button" class="icon-btn" id="modal-close-btn" aria-label="Tutup">&times;</button>
        </div>
        <div>${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ""}
      </div>
    </div>
  `;
  const close = () => closeModal();
  root.querySelector("#modal-close-btn")?.addEventListener("click", close);
  root.querySelector("#active-modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "active-modal-backdrop") close();
  });
}

export function closeModal() {
  const root = document.getElementById("modal-root");
  if (root) root.innerHTML = "";
}

export function renderBarChartSvg(items, { height = 180, maxVal = 4.0, color = "#0093ff", formatVal = (v) => v.toFixed(2) } = {}) {
  const width = 480;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const count = Math.max(items.length, 1);
  const slotW = innerW / count;
  const barW = Math.min(38, slotW * 0.52);

  const ticks = [0, maxVal * 0.5, maxVal];
  const grid = ticks
    .map((t) => {
      const y = padTop + innerH - (t / maxVal) * innerH;
      const lbl = Number.isInteger(maxVal) && maxVal > 4 ? String(Math.round(t)) : t.toFixed(1);
      return `
        <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" stroke="#e5eaf1" stroke-dasharray="${t === 0 ? "" : "3 3"}" stroke-width="1" />
        <text x="${padLeft - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="#64748b">${escapeHtml(lbl)}</text>
      `;
    })
    .join("");

  const bars = items
    .map((it, idx) => {
      const ratio = Math.min(1, Math.max(0, Number(it.value || 0) / maxVal));
      const bh = ratio * innerH;
      const x = padLeft + idx * slotW + (slotW - barW) / 2;
      const y = padTop + innerH - bh;
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${it.color || color}" />
        <text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(12, y - 6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b">${escapeHtml(formatVal(it.value))}</text>
        <text x="${(x + barW / 2).toFixed(1)}" y="${(height - 9).toFixed(1)}" text-anchor="middle" font-size="11" fill="#64748b">${escapeHtml(it.label)}</text>
      `;
    })
    .join("");

  return `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Grafik batang">
      ${grid}
      ${bars}
    </svg>
  `;
}

export function renderMockQrSvg(seed = "ITEBA") {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const cells = [];
  const size = 9;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const corner = (r < 2 && c < 2) || (r < 2 && c >= size - 2) || (r >= size - 2 && c < 2);
      const bit = ((hash >>> ((r * size + c) % 31)) ^ (r * 7 + c * 13)) & 1;
      if (corner || bit) {
        cells.push(`<rect x="${c * 6}" y="${r * 6}" width="5" height="5" rx="1" fill="#0f172a" />`);
      }
    }
  }
  return `<svg viewBox="0 0 ${size * 6} ${size * 6}" width="66" height="66" style="background:#fff;padding:4px;border-radius:6px">${cells.join("")}</svg>`;
}
