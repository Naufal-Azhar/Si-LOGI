// Interactive 3D Hoverboard Card Tilt + Real-time Sidebar & Drawer Swipe Gestures

export function initHoverboardCards(root = document) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const cards = root.querySelectorAll(".hover-3d");

  cards.forEach((card) => {
    if (card.dataset.hover3dBound === "1") return;
    card.dataset.hover3dBound = "1";

    const maxTilt = Number(card.dataset.tilt || 8);

    const onMove = (e) => {
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * maxTilt * 2;
      const rotX = (0.5 - py) * maxTilt * 2;

      card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      card.classList.add("is-tilting");
      card.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-4px) scale(1.015)`;
    };

    const onLeave = () => {
      card.classList.remove("is-tilting");
      card.style.transform = "";
    };

    card.addEventListener("pointermove", onMove, { passive: true });
    card.addEventListener("pointerleave", onLeave, { passive: true });
  });
}

let swipeInitialized = false;

/**
 * Gestur swipe real-time untuk membuka/menutup Sidebar (sentuh layar atau drag mouse):
 * - Geser kanan dari tepi kiri -> buka sidebar
 * - Geser kiri pada sidebar terbuka / backdrop -> tutup sidebar
 */
export function initGlobalSwipeGestures({ onSidebarStateChange, onAiDrawerClose }) {
  if (swipeInitialized) return;
  swipeInitialized = true;

  let active = null; // { target: 'sidebar' | 'ai', mode: 'open' | 'close', startX, startY, width, lastDx }

  const isMobile = () => window.innerWidth <= 960;

  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button && e.button !== 0) return;
      const sidebar = document.getElementById("sidebar");
      const shell = document.querySelector(".app-shell");
      const aiDrawer = document.getElementById("ai-drawer");
      if (!sidebar || !shell) return;

      // Abaikan swipe saat interaksi di input/select/textarea
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;

      // 1. Swipe right on open AI Drawer -> close
      if (aiDrawer?.classList.contains("open") && aiDrawer.contains(e.target)) {
        active = { target: "ai", mode: "close", startX: e.clientX, startY: e.clientY, width: aiDrawer.offsetWidth || 400, lastDx: 0, el: aiDrawer };
        return;
      }

      const sidebarOpen = isMobile()
        ? sidebar.classList.contains("open")
        : !shell.classList.contains("sidebar-collapsed");

      // 2. Swipe left on open sidebar or backdrop -> close
      const onSidebarOrBackdrop = sidebar.contains(e.target) || e.target.id === "sidebar-backdrop";
      if (sidebarOpen && onSidebarOrBackdrop) {
        active = { target: "sidebar", mode: "close", startX: e.clientX, startY: e.clientY, width: sidebar.offsetWidth || 250, lastDx: 0, el: sidebar };
        return;
      }

      // 3. Swipe right from left edge (0..38px) -> open sidebar
      if (!sidebarOpen && e.clientX <= 38) {
        active = { target: "sidebar", mode: "open", startX: e.clientX, startY: e.clientY, width: sidebar.offsetWidth || 250, lastDx: 0, el: sidebar };
      }
    },
    { passive: true }
  );

  document.addEventListener(
    "pointermove",
    (e) => {
      if (!active) return;
      const dx = e.clientX - active.startX;
      const dy = e.clientY - active.startY;
      // Abaikan jika gerakan dominan vertikal (scroll halaman)
      if (!active.engaged && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
        active = null;
        return;
      }
      if (!active.engaged && Math.abs(dx) < 8) return;
      active.engaged = true;
      active.lastDx = dx;

      const el = active.el;
      el.classList.add("dragging");

      if (active.target === "sidebar") {
        const backdrop = document.getElementById("sidebar-backdrop");
        if (active.mode === "open") {
          const tx = Math.min(0, -active.width + Math.max(0, dx));
          el.style.transform = `translateX(${tx}px)`;
          if (isMobile() && backdrop) {
            const p = Math.min(1, Math.max(0, dx / active.width));
            backdrop.style.opacity = String(p);
            backdrop.style.pointerEvents = p > 0.1 ? "auto" : "none";
          }
        } else {
          const tx = Math.max(-active.width, Math.min(0, dx));
          el.style.transform = `translateX(${tx}px)`;
          if (isMobile() && backdrop) {
            const p = Math.min(1, Math.max(0, 1 + dx / active.width));
            backdrop.style.opacity = String(p);
          }
        }
      } else if (active.target === "ai") {
        const tx = Math.max(0, Math.min(active.width, dx));
        el.style.transform = `translateX(${tx}px)`;
      }
    },
    { passive: true }
  );

  const finishSwipe = () => {
    if (!active) return;
    const cur = active;
    active = null;
    if (!cur.engaged) return;

    const el = cur.el;
    el.classList.remove("dragging");
    el.style.transform = "";

    const backdrop = document.getElementById("sidebar-backdrop");
    if (backdrop) {
      backdrop.style.opacity = "";
      backdrop.style.pointerEvents = "";
    }

    const threshold = cur.width * 0.28;
    if (cur.target === "sidebar") {
      if (cur.mode === "open" && cur.lastDx > threshold) {
        onSidebarStateChange?.(true);
      } else if (cur.mode === "close" && cur.lastDx < -threshold) {
        onSidebarStateChange?.(false);
      }
    } else if (cur.target === "ai") {
      if (cur.lastDx > threshold) {
        onAiDrawerClose?.();
      }
    }
  };

  document.addEventListener("pointerup", finishSwipe, { passive: true });
  document.addEventListener("pointercancel", finishSwipe, { passive: true });
}
