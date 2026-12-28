import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../lib/api';
import { VALID_SLUGS } from '../lib/utils';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import ChatCoPilot from '../components/ChatCoPilot';
import CommandBar from '../components/CommandBar';
import SourcesDrawer from '../components/SourcesDrawer';
import MenuViews from './MenuViews';

export default function DashboardShell({ mahasiswa, onLogout }) {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [privacyMode, setPrivacyMode] = useState(false);
  const [xrayMode, setXrayMode] = useState(false);
  const [chatOpen, setChatOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandBarOpen, setCommandBarOpen] = useState(false);
  const [highlightRowId, setHighlightRowId] = useState(null);
  const [pendingPrompt, setPendingPrompt] = useState('');
  const [briefingData, setBriefingData] = useState(null);
  const [sourcesDrawer, setSourcesDrawer] = useState({ open: false, sources: [] });

  const highlightTimerRef = useRef(null);

  useEffect(() => {
    api
      .briefing()
      .then((res) => setBriefingData(res))
      .catch(() => setBriefingData(null));
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandBarOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCommandBarOpen(false);
        setSourcesDrawer((prev) => ({ ...prev, open: false }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const handleUiAction = useCallback((uiAction) => {
    if (!uiAction) return;
    if (uiAction.navigate_to && VALID_SLUGS.has(uiAction.navigate_to)) {
      setActiveMenu(uiAction.navigate_to);
    }
    if (uiAction.highlight_row_id) {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      setHighlightRowId(null);
      requestAnimationFrame(() => {
        setHighlightRowId(uiAction.highlight_row_id);
      });
      highlightTimerRef.current = setTimeout(() => {
        setHighlightRowId(null);
      }, 3200);
    }
  }, []);

  const handleAskAI = useCallback((promptText) => {
    setChatOpen(true);
    setPendingPrompt(promptText);
  }, []);

  return (
    <div className="min-h-screen flex bg-[#f4f6f9]">
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={(id) => {
          setActiveMenu(id);
          setHighlightRowId(null);
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          mahasiswa={mahasiswa}
          privacyMode={privacyMode}
          onTogglePrivacy={setPrivacyMode}
          onOpenCommandBar={() => setCommandBarOpen(true)}
          onToggleChat={() => setChatOpen((prev) => !prev)}
          chatOpen={chatOpen}
          onLogout={onLogout}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeMenu}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              <MenuViews
                activeMenu={activeMenu}
                mahasiswa={mahasiswa}
                privacyMode={privacyMode}
                highlightRowId={highlightRowId}
                briefingData={briefingData}
                onNavigate={setActiveMenu}
                onAskAI={handleAskAI}
              />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <ChatCoPilot
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        xrayMode={xrayMode}
        onToggleXRay={setXrayMode}
        onUiAction={handleUiAction}
        onOpenSources={(sources) => setSourcesDrawer({ open: true, sources })}
        pendingPrompt={pendingPrompt}
        onConsumePendingPrompt={() => setPendingPrompt('')}
        briefingData={briefingData}
      />

      <CommandBar
        open={commandBarOpen}
        onClose={() => setCommandBarOpen(false)}
        onNavigate={(id) => {
          setActiveMenu(id);
          setHighlightRowId(null);
        }}
        onAskAI={handleAskAI}
        privacyMode={privacyMode}
        onTogglePrivacy={setPrivacyMode}
        xrayMode={xrayMode}
        onToggleXRay={setXrayMode}
      />

      <SourcesDrawer
        open={sourcesDrawer.open}
        sources={sourcesDrawer.sources}
        onClose={() => setSourcesDrawer((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
