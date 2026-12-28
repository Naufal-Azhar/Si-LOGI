import { motion } from 'framer-motion';
import { Badge } from './ui/Primitives';

export default function XRayPanel({ telemetry }) {
  if (!telemetry) return null;

  const isPassed = String(telemetry.guardrail_status || '').toUpperCase().includes('PASSED');
  const threshold = Number(telemetry.threshold_used ?? 0.35);
  const tfidf = Number(telemetry.tfidf_top_score ?? 0);
  const embed = Number(telemetry.embedding_top_score ?? 0);
  const tools = telemetry.tools_called || [];

  const toPct = (v) => Math.max(0, Math.min(100, Math.round(v * 100)));

  return (
    <div className="mt-2.5 rounded-xl border border-slate-700 bg-slate-900 text-slate-100 p-3 text-[11px] space-y-2.5 shadow-inner">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 font-bold text-sky-300">
          <i className="las la-microscope text-sm" />
          <span>LIVE AI X-RAY TELEMETRY</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            className={
              isPassed
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
            }
          >
            <i className={`las ${isPassed ? 'la-check-circle' : 'la-ban'}`} />
            {telemetry.guardrail_status}
          </Badge>
          <span className="text-slate-400 font-mono">{telemetry.latency_ms ?? 0} ms</span>
        </div>
      </div>

      {/* Bar Perbandingan TF-IDF vs Multilingual Embedding */}
      <div className="space-y-2">
        <div>
          <div className="flex justify-between text-[10px] mb-1">
            <span className="text-slate-300">Skenario 1 — TF-IDF (Keyword)</span>
            <span className="font-mono font-bold text-amber-300">{tfidf.toFixed(2)}</span>
          </div>
          <div className="relative h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${toPct(tfidf)}%` }}
              transition={{ duration: 0.45 }}
              className="h-full bg-amber-400 rounded-full"
            />
            <div
              style={{ left: `${toPct(threshold)}%` }}
              title={`Threshold ${threshold}`}
              className="absolute top-0 bottom-0 w-0.5 bg-white/80"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between text-[10px] mb-1">
            <span className="text-slate-300">Skenario 2 — Multilingual Embedding (Cosine)</span>
            <span className="font-mono font-bold text-emerald-300">{embed.toFixed(2)}</span>
          </div>
          <div className="relative h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${toPct(embed)}%` }}
              transition={{ duration: 0.55 }}
              className={isPassed ? 'h-full bg-emerald-400 rounded-full' : 'h-full bg-rose-400 rounded-full'}
            />
            <div
              style={{ left: `${toPct(threshold)}%` }}
              title={`Threshold ${threshold}`}
              className="absolute top-0 bottom-0 w-0.5 bg-white/80"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>Garis putih = Guardrail Threshold ({threshold.toFixed(2)})</span>
          <span className="font-mono">{embed > tfidf ? `+${(embed - tfidf).toFixed(2)} delta` : ''}</span>
        </div>
      </div>

      {/* Tools Called */}
      <div className="flex items-center flex-wrap gap-1.5 pt-1 border-t border-slate-800">
        <span className="text-slate-400">Tools:</span>
        {tools.length > 0 ? (
          tools.map((t) => (
            <span
              key={t}
              className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] text-sky-200"
            >
              {t}()
            </span>
          ))
        ) : (
          <span className="text-slate-500">-</span>
        )}
      </div>
    </div>
  );
}
