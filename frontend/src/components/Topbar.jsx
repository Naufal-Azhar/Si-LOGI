import { Button, Switch } from './ui/Primitives';
import { cn } from '../lib/utils';

export default function Topbar({
  mahasiswa,
  privacyMode,
  onTogglePrivacy,
  onOpenCommandBar,
  onToggleChat,
  chatOpen,
  onLogout,
  onOpenMobileMenu,
}) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          aria-label="Buka menu"
        >
          <i className="las la-bars text-xl" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-800 truncate">
              {mahasiswa?.nama || 'Mahasiswa'}
            </span>
            <span className="hidden sm:inline-flex items-center rounded-full bg-blue-50 text-[#275bb9] border border-blue-200 px-2 py-0.5 text-[11px] font-bold">
              Kelas {mahasiswa?.kelas}
            </span>
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <span>
              NIM:{' '}
              <span className={cn('font-semibold text-slate-700', privacyMode && 'privacy-blur')}>
                {mahasiswa?.nim}
              </span>
            </span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="hidden sm:inline">
              {mahasiswa?.prodi} • Sem {mahasiswa?.semester}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Tombol Command Bar Ctrl+K */}
        <button
          type="button"
          onClick={onOpenCommandBar}
          className="hidden md:flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs text-slate-500 transition-colors cursor-pointer"
        >
          <i className="las la-search text-sm text-slate-400" />
          <span>Cari menu / Tanya AI...</span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-bold bg-white border border-slate-200 rounded text-slate-600">
            Ctrl+K
          </kbd>
        </button>

        {/* Sakelar Mode Privasi */}
        <div className="hidden sm:flex items-center px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
          <Switch
            checked={privacyMode}
            onChange={onTogglePrivacy}
            label="Privasi"
          />
        </div>

        {/* Toggle mobile privacy icon */}
        <button
          type="button"
          onClick={() => onTogglePrivacy(!privacyMode)}
          className={cn(
            'sm:hidden h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer',
            privacyMode
              ? 'bg-amber-50 border-amber-300 text-amber-700'
              : 'bg-white border-slate-200 text-slate-600'
          )}
          title="Mode Privasi"
        >
          <i className={cn('las text-lg', privacyMode ? 'la-eye-slash' : 'la-eye')} />
        </button>

        {/* Tombol AI Co-Pilot */}
        <Button
          size="sm"
          onClick={onToggleChat}
          className={cn(
            'h-9',
            chatOpen
              ? 'bg-[#27358b] hover:bg-[#1f2a70]'
              : 'bg-[#275bb9] hover:bg-[#204c9c]'
          )}
        >
          <i className="las la-robot text-base" />
          <span className="hidden sm:inline">AI Co-Pilot</span>
        </Button>

        {/* Logout */}
        <Button
          size="sm"
          variant="outline"
          onClick={onLogout}
          className="h-9 text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50"
          title="Keluar"
        >
          <i className="las la-sign-out-alt text-base" />
          <span className="hidden md:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
