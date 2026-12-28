import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MENU_ITEMS, QUICK_DEMO_PROMPTS } from '../lib/utils';

export default function CommandBar({
  open,
  onClose,
  onNavigate,
  onAskAI,
  privacyMode,
  onTogglePrivacy,
  xrayMode,
  onToggleXRay,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const q = query.trim().toLowerCase();
  const filteredMenus = MENU_ITEMS.filter((m) => m.label.toLowerCase().includes(q));
  const filteredPrompts = QUICK_DEMO_PROMPTS.filter(
    (p) => p.label.toLowerCase().includes(q) || p.prompt.toLowerCase().includes(q)
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    onAskAI(query.trim());
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <form onSubmit={handleSubmit} className="flex items-center gap-3 px-4 py-3 border-b border-slate-200">
              <i className="las la-terminal text-xl text-[#275bb9]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ketik nama menu atau langsung tanya AI Co-Pilot (Enter)..."
                className="flex-1 text-sm text-slate-800 placeholder:text-slate-400 outline-none bg-transparent"
              />
              <button
                type="button"
                onClick={onClose}
                className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-500 cursor-pointer"
              >
                ESC
              </button>
            </form>

            <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    onAskAI(query.trim());
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-left text-sm text-[#275bb9] font-semibold cursor-pointer"
                >
                  <i className="las la-robot text-lg" />
                  <span>Tanya AI Co-Pilot: &ldquo;{query.trim()}&rdquo;</span>
                </button>
              )}

              <div>
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Prompt Demo Cepat
                </div>
                {filteredPrompts.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      onAskAI(p.prompt);
                      onClose();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 text-left text-sm text-slate-700 cursor-pointer"
                  >
                    <i className={`las ${p.icon} text-lg text-[#275bb9] w-5 text-center`} />
                    <span className="font-medium">{p.prompt}</span>
                  </button>
                ))}
              </div>

              <div>
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Navigasi Menu SIAKAD
                </div>
                {filteredMenus.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onNavigate(m.id);
                      onClose();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 text-left text-sm text-slate-700 cursor-pointer"
                  >
                    <i className={`las ${m.icon} text-lg text-slate-500 w-5 text-center`} />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>

              <div className="border-t border-slate-100 pt-2">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Sakelar Cepat
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onTogglePrivacy(!privacyMode);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 text-sm text-slate-700 cursor-pointer"
                >
                  <span><i className="las la-eye-slash mr-2 text-slate-500" />Mode Privasi (Blur NIM & Nilai)</span>
                  <span className="text-xs font-bold text-[#275bb9]">{privacyMode ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onToggleXRay(!xrayMode);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-100 text-sm text-slate-700 cursor-pointer"
                >
                  <span><i className="las la-microscope mr-2 text-slate-500" />Live AI X-Ray Mode</span>
                  <span className="text-xs font-bold text-[#275bb9]">{xrayMode ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
