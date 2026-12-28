import { MENU_ITEMS, cn } from '../lib/utils';

export default function Sidebar({ activeMenu, onSelectMenu, mobileOpen, onCloseMobile }) {
  const activeGroup = MENU_ITEMS.filter((m) => m.group === 'active');
  const staticGroup = MENU_ITEMS.filter((m) => m.group === 'static');

  const handlePick = (id) => {
    onSelectMenu(id);
    if (onCloseMobile) onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full w-64 bg-[#2d3848] text-[#e4e7ea]">
      {/* Logo Brand Header */}
      <div className="flex items-center gap-3 px-5 h-16 border-b border-white/10 shrink-0">
        <img src="/iteba-logo.svg" alt="Siakad ITEBA" className="w-9 h-9 rounded-lg shadow" />
        <div className="leading-tight">
          <div className="text-base font-black tracking-wide text-white">Siakad ITEBA</div>
          <div className="text-[11px] text-slate-300/80 font-medium">CampusHelp AI Edition</div>
        </div>
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="ml-auto lg:hidden p-1 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Tutup menu"
          >
            <i className="las la-times text-xl" />
          </button>
        )}
      </div>

      {/* 13 Menu List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div>
          <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Akademik Utama
          </p>
          <ul className="space-y-1">
            {activeGroup.map((item) => {
              const isActive = activeMenu === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handlePick(item.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left',
                      isActive
                        ? 'bg-[#275bb9] text-white shadow-sm'
                        : 'text-[#e4e7ea] hover:bg-white/10 hover:text-white'
                    )}
                  >
                    <i className={cn('las text-lg w-5 text-center', item.icon)} />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Layanan & Profil
          </p>
          <ul className="space-y-1">
            {staticGroup.map((item) => {
              const isActive = activeMenu === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handlePick(item.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left',
                      isActive
                        ? 'bg-[#275bb9] text-white shadow-sm'
                        : 'text-[#e4e7ea]/90 hover:bg-white/10 hover:text-white'
                    )}
                  >
                    <i className={cn('las text-lg w-5 text-center', item.icon)} />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <div className="px-4 py-3 border-t border-white/10 text-[11px] text-slate-400 shrink-0">
        Institut Teknologi Batam
        <br />
        <span className="text-slate-300 font-semibold">Semester Ganjil 2026/2027</span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex shrink-0 h-screen sticky top-0">{navContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
