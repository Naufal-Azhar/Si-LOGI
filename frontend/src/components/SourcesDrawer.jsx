import { AnimatePresence, motion } from 'framer-motion';
import { Badge } from './ui/Primitives';

export default function SourcesDrawer({ sources, open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 w-full max-w-md h-full bg-white shadow-2xl border-l border-slate-200 flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <i className="las la-file-alt text-xl text-[#275bb9]" />
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Bukti Kutipan Sumber RAG</h3>
                  <p className="text-[11px] text-slate-500">Dokumen resmi / data terverifikasi</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <i className="las la-times text-lg" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {(!sources || sources.length === 0) ? (
                <p className="text-sm text-slate-500">Tidak ada kutipan dokumen untuk jawaban ini.</p>
              ) : (
                sources.map((src, idx) => (
                  <div
                    key={`${src.title}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-800">{src.title}</h4>
                      {typeof src.score === 'number' && (
                        <Badge className="bg-blue-100 text-[#275bb9] shrink-0">
                          skor {src.score.toFixed(2)}
                        </Badge>
                      )}
                    </div>
                    <blockquote className="text-xs leading-relaxed text-slate-600 border-l-2 border-[#275bb9] pl-3 italic">
                      &ldquo;{src.snippet}&rdquo;
                    </blockquote>
                  </div>
                ))
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
