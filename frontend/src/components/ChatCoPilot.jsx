import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AnimatePresence, motion } from 'framer-motion';
import { api, downloadIcsFile, sendVoiceChat, streamChat } from '../lib/api';
import { QUICK_DEMO_PROMPTS, cn } from '../lib/utils';
import { Button, Switch } from './ui/Primitives';
import XRayPanel from './XRayPanel';

export default function ChatCoPilot({
  open,
  onClose,
  xrayMode,
  onToggleXRay,
  onUiAction,
  onOpenSources,
  pendingPrompt,
  onConsumePendingPrompt,
  briefingData,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [icsBusy, setIcsBusy] = useState('');

  const bottomRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const abortRef = useRef(null);

  // Sinkronisasi riwayat chat lintas perangkat (Laptop & HP)
  useEffect(() => {
    let active = true;
    api
      .chatHistory()
      .then((res) => {
        if (!active) return;
        const mapped = (res.items || []).map((item) => ({
          id: item.id,
          role: item.role,
          content: item.content,
          sources: item.metadata?.sources || [],
          ui_action: item.metadata?.ui_action || null,
          ics_url: item.metadata?.ics_url || null,
          xray_telemetry: item.metadata?.xray_telemetry || null,
        }));
        setMessages(mapped);
      })
      .catch(() => {
        // Biarkan kosong jika belum tersinkron
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming, xrayMode]);

  // Eksekusi prompt yang dikirim dari CommandBar / tombol lain
  useEffect(() => {
    if (pendingPrompt && !streaming && !voiceBusy) {
      handleSend(pendingPrompt);
      onConsumePendingPrompt();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  const handleSend = async (rawText) => {
    const text = String(rawText ?? input).trim();
    if (!text || streaming || voiceBusy) return;

    setInput('');
    setErrorMsg('');

    const userMsg = { id: `u-${Date.now()}`, role: 'user', content: text };
    const assistantId = `a-${Date.now() + 1}`;
    const placeholder = {
      id: assistantId,
      role: 'assistant',
      content: '',
      sources: [],
      ui_action: null,
      ics_url: null,
      xray_telemetry: null,
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, placeholder]);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamChat(text, {
        signal: controller.signal,
        onToken: ({ delta }) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + (delta || '') } : m
            )
          );
        },
        onDone: (payload) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: payload.reply || m.content,
                    sources: payload.sources || [],
                    ui_action: payload.ui_action || null,
                    ics_url: payload.ics_url || null,
                    xray_telemetry: payload.xray_telemetry || null,
                    isStreaming: false,
                  }
                : m
            )
          );
          if (payload.ui_action && onUiAction) {
            onUiAction(payload.ui_action);
          }
        },
        onError: (err) => {
          setErrorMsg(err.message);
        },
      });
    } catch (err) {
      if (err.name !== 'AbortError') {
        setErrorMsg(err.message || 'Gagal menerima respons AI.');
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: 'Maaf, terjadi gangguan saat menghubungi server AI.', isStreaming: false }
              : m
          )
        );
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, isStreaming: false } : m))
      );
    }
  };

  const handleReset = async () => {
    if (streaming) {
      abortRef.current?.abort();
    }
    try {
      await api.clearChatHistory();
      setMessages([]);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mereset sesi chat.');
    }
  };

  const handleToggleVoice = async () => {
    setErrorMsg('');
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Browser atau koneksi HTTP ini tidak mendukung perekaman mikrofon (gunakan localhost atau HTTPS).');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType || 'audio/webm' });
        if (blob.size === 0) return;

        setVoiceBusy(true);
        try {
          const res = await sendVoiceChat(blob, 'rekaman.webm');
          const transcript = res.transcript || 'Pesan suara';
          setMessages((prev) => [
            ...prev,
            { id: `vu-${Date.now()}`, role: 'user', content: `🎤 ${transcript}` },
            {
              id: `va-${Date.now() + 1}`,
              role: 'assistant',
              content: res.reply || '',
              sources: res.sources || [],
              ui_action: res.ui_action || null,
              ics_url: res.ics_url || null,
              xray_telemetry: res.xray_telemetry || null,
            },
          ]);
          if (res.ui_action && onUiAction) onUiAction(res.ui_action);
        } catch (err) {
          setErrorMsg(err.message || 'Gagal memproses audio suara.');
        } finally {
          setVoiceBusy(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch {
      setErrorMsg('Izin mikrofon ditolak. Aktifkan izin mikrofon di browser untuk bertanya dengan suara.');
    }
  };

  const handleDownloadIcs = async (icsUrl) => {
    setIcsBusy(icsUrl);
    setErrorMsg('');
    try {
      await downloadIcsFile(icsUrl);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengunduh file jadwal .ics');
    } finally {
      setIcsBusy('');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Mobile backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/35 z-40 xl:hidden"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="fixed right-0 top-0 bottom-0 z-50 xl:static xl:z-20 w-full max-w-[400px] xl:w-[390px] xl:shrink-0 h-screen bg-white border-l border-slate-200 flex flex-col shadow-xl xl:shadow-none"
          >
            {/* Header Co-Pilot */}
            <div className="px-4 py-3 border-b border-slate-200 bg-gradient-to-r from-[#275bb9] to-[#27358b] text-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <i className="las la-robot text-xl" />
                </div>
                <div className="leading-tight min-w-0">
                  <div className="text-sm font-black truncate">CampusHelp AI Co-Pilot</div>
                  <div className="text-[11px] text-blue-100 truncate">Agentic SIAKAD Assistant</div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white cursor-pointer"
                  title="Reset Riwayat Sesi"
                >
                  <i className="las la-trash-alt text-lg" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white cursor-pointer"
                  title="Tutup Co-Pilot"
                >
                  <i className="las la-times text-lg" />
                </button>
              </div>
            </div>

            {/* Live AI X-Ray Mode Switch Bar */}
            <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <i className="las la-microscope text-base text-[#275bb9]" />
                <span>Live AI X-Ray Mode</span>
              </div>
              <Switch checked={xrayMode} onChange={onToggleXRay} />
            </div>

            {/* Message Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f8fafc]">
              {/* Briefing Proaktif Kalender Akademik */}
              {briefingData && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-3 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold text-[#27358b]">
                    <i className="las la-bullhorn text-sm" />
                    <span>{briefingData.phase}</span>
                  </div>
                  <div className="text-slate-700 copilot-markdown">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{briefingData.message || ''}</ReactMarkdown>
                  </div>
                </div>
              )}

              {messages.length === 0 && (
                <div className="text-center py-6 px-3 text-xs text-slate-500">
                  <i className="las la-comments text-4xl text-slate-300 mb-2 block" />
                  Pilih salah satu tombol <strong>Quick Demo Prompts</strong> di bawah atau ketik pertanyaan akademikmu.
                </div>
              )}

              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div key={msg.id} className={cn('flex flex-col', isUser ? 'items-end' : 'items-start')}>
                    <div
                      className={cn(
                        'max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm',
                        isUser
                          ? 'bg-[#275bb9] text-white rounded-br-sm'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                      )}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <div className="copilot-markdown">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content || (msg.isStreaming ? 'Mengetik...' : '')}
                          </ReactMarkdown>
                          {msg.isStreaming && (
                            <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-[#275bb9] animate-pulse align-middle" />
                          )}
                        </div>
                      )}
                    </div>

                    {/* Auto-Navigate indicator chip */}
                    {!isUser && msg.ui_action?.navigate_to && (
                      <button
                        type="button"
                        onClick={() => onUiAction && onUiAction(msg.ui_action)}
                        className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 cursor-pointer"
                      >
                        <i className="las la-magic text-xs" />
                        Lihat {msg.ui_action.navigate_to.replaceAll('_', ' ')}
                        {msg.ui_action.highlight_row_id ? ` (${msg.ui_action.highlight_row_id})` : ''}
                      </button>
                    )}

                    {/* Source Citation Badges -> Buka Drawer Bukti Pasal */}
                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenSources(msg.sources)}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#275bb9] cursor-pointer"
                        >
                          <i className="las la-book-open text-xs" />
                          {msg.sources.length} Bukti Sumber RAG
                        </button>
                      </div>
                    )}

                    {/* Kartu Unduh .ics Google Calendar */}
                    {!isUser && msg.ics_url && (
                      <div className="mt-2 w-full max-w-[92%] rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                            <i className="las la-calendar-plus text-xl" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-emerald-900 truncate">
                              File Jadwal Kuliah (.ics)
                            </div>
                            <div className="text-[11px] text-emerald-700 truncate">
                              Siap impor ke Google Calendar
                            </div>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleDownloadIcs(msg.ics_url)}
                          disabled={icsBusy === msg.ics_url}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 h-8"
                        >
                          <i className="las la-download" />
                          {icsBusy === msg.ics_url ? '...' : 'Unduh'}
                        </Button>
                      </div>
                    )}

                    {/* Panel Live AI X-Ray Telemetri */}
                    {!isUser && xrayMode && msg.xray_telemetry && (
                      <div className="w-full max-w-[96%]">
                        <XRayPanel telemetry={msg.xray_telemetry} />
                      </div>
                    )}
                  </div>
                );
              })}

              {voiceBusy && (
                <div className="text-xs text-[#275bb9] flex items-center gap-2 px-1">
                  <i className="las la-spinner la-spin text-base" />
                  Mengirim & memproses rekaman suara...
                </div>
              )}

              {errorMsg && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] text-rose-700 flex items-start gap-2">
                  <i className="las la-exclamation-circle text-sm mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* 4 Quick Demo Prompt Chips */}
            <div className="px-3 pt-2.5 pb-1.5 bg-white border-t border-slate-200 shrink-0">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_DEMO_PROMPTS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    disabled={streaming || voiceBusy}
                    onClick={() => handleSend(chip.prompt)}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 hover:text-[#275bb9] px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <i className={`las ${chip.icon} text-xs`} />
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Bar + Mic MediaRecorder */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 bg-white flex items-center gap-2 shrink-0"
            >
              <button
                type="button"
                onClick={handleToggleVoice}
                disabled={streaming || voiceBusy}
                className={cn(
                  'h-10 w-10 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 disabled:opacity-50',
                  recording
                    ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                )}
                title={recording ? 'Berhenti merekam' : 'Tanya pakai suara (Mic)'}
              >
                <i className={cn('las text-xl', recording ? 'la-stop' : 'la-microphone')} />
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={streaming || voiceBusy || recording}
                placeholder={recording ? 'Merekam suara... klik stop' : 'Tanya jadwal, target UAS, kalender...'}
                className="flex-1 h-10 px-3 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#275bb9] focus:ring-2 focus:ring-[#275bb9]/20"
              />

              <Button
                type="submit"
                size="icon"
                disabled={!input.trim() || streaming || voiceBusy || recording}
                className="h-10 w-10 shrink-0"
                title="Kirim"
              >
                <i className="las la-paper-plane text-lg" />
              </Button>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
