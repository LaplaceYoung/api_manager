import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { InitVaultView } from "./components/views/InitVaultView";
import { UnlockVaultView } from "./components/views/UnlockVaultView";
import "./index.css";

import { DashboardView } from "./components/views/DashboardView";
import { ToastProvider } from "./components/ui/Toast";
import { Settings, KeyRound } from "lucide-react";
import { SettingsPanel } from "./components/views/SettingsPanel";
import { useI18n } from "./i18n";
import { ThemeProvider } from "./contexts/ThemeContext";

export type AppViewState = 'LOADING' | 'INIT' | 'UNLOCK' | 'DASHBOARD';

function AppContent() {
  const { t } = useI18n();
  const [viewState, setViewState] = useState<AppViewState>('LOADING');
  const [showSettings, setShowSettings] = useState(false);

  const checkAuthState = async () => {
    try {
      const isInit = await invoke<boolean>("check_vault_initialized");
      if (!isInit) { setViewState('INIT'); return; }
      const isUnlocked = await invoke<boolean>("check_vault_unlocked");
      setViewState(isUnlocked ? 'DASHBOARD' : 'UNLOCK');
    } catch (e) {
      console.error("Auth check failed:", e);
    }
  };

  useEffect(() => { checkAuthState(); }, []);

  if (viewState === 'LOADING') {
    return (
      <div className={`flex flex-col items-center justify-center min-h-screen bg-background text-foreground`}>
        <div className="flex flex-col items-center gap-6 animate-in fade-in zoom-in-50 duration-700">
          <div className="w-16 h-16 rounded-md glass-panel flex items-center justify-center core-breathing"
            style={{ borderRadius: 'var(--card-radius)' }}>
            <KeyRound size={28} className="text-primary" />
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-5 h-5 rounded-full border-2 border-current/30 border-t-primary animate-spin" />
            <p className="text-xs font-bold text-muted-foreground tracking-[0.3em] font-display uppercase glitch-text" data-text={t("LOADING FORGE")}>{t("LOADING FORGE")}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-foreground font-sans selection:bg-secondary selection:text-secondary-foreground flex flex-col relative overflow-hidden">
      {/* 动态背景层 — 特殊主题特效混合 */}
      <div className="fixed inset-0 z-[-1] pointer-events-none">
        <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px]" />
        <div className="absolute inset-0 transition-all duration-500"
          style={{
            opacity: 0.2,
            backgroundImage: `
                  radial-gradient(circle at 20% 80%, var(--primary) 0%, transparent 40%),
                  radial-gradient(circle at 80% 20%, var(--accent) 0%, transparent 40%)
                `
          }}
        />
      </div>
      {viewState === 'INIT' && <InitVaultView onInitSuccess={() => setViewState('DASHBOARD')} />}
      {viewState === 'UNLOCK' && <UnlockVaultView onUnlockSuccess={() => setViewState('DASHBOARD')} />}
      {
        viewState === 'DASHBOARD' && (
          <div className="flex-1 p-6 lg:p-8 animate-in fade-in duration-500 delay-100 fill-mode-both">
            <div className="max-w-4xl mx-auto space-y-6 relative z-10">
              {/* 顶部导航栏 */}
              <header className="flex items-center justify-between glass-panel px-6 py-4 relative glow-border animate-in slide-in-from-top-4 duration-500"
                style={{ borderRadius: 'var(--card-radius)' }}>
                <div>
                  <h1 className="text-2xl font-bold font-display tracking-wider uppercase">
                    {t("API Vault")}
                  </h1>
                  <p className="text-xs font-mono text-muted-foreground mt-0.5">{t("LOCAL::SECURE_STORAGE::HUB")}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className={`p-2 rounded-md tactile-btn transition-colors border border-transparent
                      ${showSettings
                        ? "bg-primary/10 text-primary border-primary/30"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary"}`}
                    title="系统环境配置"
                  >
                    <Settings size={18} className={`transition-transform duration-500 ${showSettings ? "rotate-180" : ""}`} />
                  </button>
                  <button
                    onClick={async () => { await invoke("lock_vault"); setViewState('UNLOCK'); }}
                    className="px-4 py-2 text-xs font-mono font-bold uppercase tactile-btn text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-all border border-transparent hover:border-destructive/30"
                  >
                    {t("LOCK_SYSTEM")}
                  </button>
                </div>
              </header>

              {/* 主题及系统配置面板 */}
              {showSettings && <SettingsPanel />}

              {/* 主内容 */}
              <main>
                <DashboardView />
              </main>
            </div>
          </div>
        )
      }
    </div >
  );
}

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
