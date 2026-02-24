import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useToast } from "../ui/Toast";
import { Lock, Download, ClipboardPaste, Save, Globe, Palette, Check, SlidersHorizontal } from "lucide-react";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Button } from "../ui/button";
import { useI18n } from "../../i18n";
import { useTheme } from "../../contexts/ThemeContext";

export function SettingsPanel() {
    const { toast } = useToast();
    const { t, lang, setLang } = useI18n();
    const { theme, setTheme, themes, panelAlpha, setPanelAlpha } = useTheme();
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [allowPaste, setAllowPaste] = useState(() => localStorage.getItem("settings-allow-paste") !== "false");

    const toggleLang = () => {
        setLang(lang === "zh" ? "en" : "zh");
    };

    const handleChangePassword = async () => {
        if (!oldPassword || !newPassword) {
            toast(t("密码不能为空"), "error");
            return;
        }
        if (newPassword.length < 6) {
            toast(t("新密码太短 (至少6位)"), "error");
            return;
        }

        try {
            const success = await invoke<boolean>("change_master_password", { oldPassword, newPassword });
            if (success) {
                toast(t("系统主密钥已更换，底层数据已重加密"), "success");
                setOldPassword("");
                setNewPassword("");
            } else {
                toast(t("旧密码验证失败"), "error");
            }
        } catch (e) {
            toast(t("修改密码失败: ") + e, "error");
        }
    };

    const handleExportVault = async () => {
        try {
            const keys: any[] = await invoke("fetch_api_keys");
            if (keys.length === 0) {
                toast(t("金库为空，无需导出"), "info");
                return;
            }

            let exportData = [];
            for (const k of keys) {
                const plaintext = await invoke<string>("get_api_key_plaintext", { id: k.id });
                exportData.push({
                    provider: k.provider,
                    name: k.name,
                    tags: k.tags,
                    key: plaintext,
                    base_url: k.base_url
                });
            }

            const jsonStr = JSON.stringify(exportData, null, 2);

            const { writeText } = await import('@tauri-apps/plugin-clipboard-manager');
            await writeText(jsonStr);
            toast(t("全金库密钥已导出为 JSON 格式并复制至剪贴板"), "success");
        } catch (e) {
            toast(t("导出数据失败: ") + e, "error");
        }
    };

    return (
        <div className="glass-panel p-6 animate-in fade-in slide-in-from-top-4 duration-300 space-y-6 relative overflow-hidden"
            style={{ borderRadius: 'var(--card-radius)' }}>
            <h3 className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-widest flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    {t("SYSTEM_ENVIRONMENT_CONFIG // TIER_1_ACCESS")}
                </div>
                <button
                    onClick={toggleLang}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-border bg-secondary hover:bg-secondary/80 text-foreground transition-colors tactile-btn uppercase"
                >
                    <Globe size={12} className="text-muted-foreground" />
                    <span>{lang === "zh" ? "EN" : "ZH"}</span>
                </button>
            </h3>

            {/* 主题选择器 */}
            <div className="space-y-4">
                <Label className="text-foreground/80 text-[10px] uppercase tracking-wider font-semibold border-b border-border pb-2 flex items-center gap-2">
                    <Palette size={14} className="text-accent" /> {t("VISUAL_THEME (视觉主题)")}
                </Label>
                <div className="grid grid-cols-5 gap-3 pt-2">
                    {themes.map((tm) => {
                        const isActive = theme === tm.id;
                        return (
                            <button
                                key={tm.id}
                                onClick={() => setTheme(tm.id)}
                                className={`group relative flex flex-col items-center gap-2.5 p-3 rounded-lg border-2 transition-all duration-300 tactile-btn
                                    ${isActive
                                        ? "border-primary shadow-[0_0_20px_var(--glow-color)]"
                                        : `border-border hover:border-primary/40 hover:bg-card/50`
                                    }`}
                            >
                                {/* 预览色块 */}
                                <div className="relative w-full aspect-[4/3] rounded overflow-hidden"
                                    style={{ background: tm.preview.bg }}>
                                    <div className="absolute inset-x-2 bottom-2 h-2 rounded-sm"
                                        style={{ background: tm.preview.primary }} />
                                    <div className="absolute top-2 left-2 w-3/5 h-1 rounded-sm"
                                        style={{ background: tm.preview.text, opacity: 0.6 }} />
                                    <div className="absolute top-4 left-2 w-2/5 h-1 rounded-sm"
                                        style={{ background: tm.preview.text, opacity: 0.3 }} />
                                    {isActive && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                            <Check size={18} className="text-white drop-shadow-lg" />
                                        </div>
                                    )}
                                </div>
                                {/* 名称和描述 */}
                                <div className="text-center">
                                    <div className={`text-[10px] font-bold tracking-wide ${isActive ? "text-primary" : "text-foreground/80"}`}>
                                        {tm.name}
                                    </div>
                                    <div className="text-[8px] text-muted-foreground leading-tight mt-0.5">
                                        {tm.description}
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 透明度调节 滑块 */}
            <div className="space-y-4 pt-2">
                <Label className="text-foreground/80 text-[10px] uppercase tracking-wider font-semibold border-b border-border pb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <SlidersHorizontal size={14} className="text-secondary-foreground" />
                        {t("UI_TRANSPARENCY (界面不透明度)")}
                    </div>
                    <span className="font-mono text-primary">{panelAlpha}%</span>
                </Label>
                <div className="px-2">
                    <input
                        type="range"
                        min="10"
                        max="100"
                        step="5"
                        value={panelAlpha}
                        onChange={(e) => setPanelAlpha(parseInt(e.target.value))}
                        className="w-full accent-primary h-1 bg-secondary rounded-lg appearance-none cursor-pointer focus:outline-none"
                    />
                    <div className="flex justify-between text-[10px] text-muted-foreground font-mono mt-2 uppercase tracking-widest">
                        <span>Glass</span>
                        <span>Opaque</span>
                    </div>
                </div>
            </div>

            {/* 安全与数据配置 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6">

                <div className="space-y-4">
                    <Label className="text-foreground/80 text-[10px] uppercase tracking-wider font-semibold border-b border-border pb-2 flex items-center gap-2">
                        <Lock size={14} className="text-amber-500" /> {t("MASTER_CYPHER_REKEY (修改主密钥)")}
                    </Label>
                    <div className="space-y-3 pt-2">
                        <Input
                            type="password"
                            placeholder={t("CURRENT_PASSWORD")}
                            value={oldPassword}
                            onChange={(e) => setOldPassword(e.target.value)}
                            className={`h-8 border-border font-mono text-xs placeholder:text-muted-foreground/50 focus:border-amber-500/50 bg-card/50`}
                        />
                        <div className="flex gap-2">
                            <Input
                                type="password"
                                placeholder={t("NEW_PASSWORD")}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className={`h-8 border-border font-mono text-xs placeholder:text-muted-foreground/50 focus:border-amber-500/50 flex-1 bg-card/50`}
                            />
                            <Button
                                onClick={handleChangePassword}
                                className="h-8 bg-amber-500/10 text-amber-500 border border-amber-500/30 hover:bg-amber-500/20 tactile-btn font-mono text-[10px] tracking-widest px-4 transition-colors"
                            >
                                {t("UPDATE")}
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <Label className="text-foreground/80 text-[10px] uppercase tracking-wider font-semibold border-b border-border pb-2 flex items-center gap-2">
                        <Save size={14} className="text-emerald-500" /> {t("DATA_VAULT_OPERATIONS (数据操作)")}
                    </Label>

                    <div className="flex flex-col space-y-3 pt-2">
                        <button
                            onClick={() => {
                                const next = !allowPaste;
                                setAllowPaste(next);
                                localStorage.setItem("settings-allow-paste", next.toString());
                            }}
                            className={`flex items-center justify-between p-3 rounded-md border text-left transition-colors tactile-btn
                                ${allowPaste
                                    ? 'bg-emerald-500/10 border-emerald-500/30'
                                    : `border-border bg-card/30 hover:bg-card/80 hover:border-border`}`}
                        >
                            <div className="flex items-center gap-3">
                                <ClipboardPaste size={16} className={allowPaste ? 'text-emerald-500' : 'text-muted-foreground'} />
                                <div>
                                    <div className={`font-display font-bold text-xs tracking-wide ${allowPaste ? 'text-emerald-400' : 'text-muted-foreground'}`}>
                                        {t("允许系统级粘贴 (PASTE)")}
                                    </div>
                                    <div className="font-mono text-[9px] text-muted-foreground">
                                        {t("允许跨系统由剪贴板快速填充表单")}
                                    </div>
                                </div>
                            </div>
                            <div className={`text-[9px] font-mono px-2 py-0.5 rounded border 
                                ${allowPaste ? 'border-emerald-500/50 text-emerald-400' : 'border-border text-muted-foreground'}`}>
                                {t(allowPaste ? 'ENABLED' : 'DISABLED')}
                            </div>
                        </button>

                        <button
                            onClick={handleExportVault}
                            className={`flex items-center justify-center gap-2 p-3 rounded-md border border-border transition-colors tactile-btn group bg-card/50 hover:bg-card/80`}
                        >
                            <Download size={16} className="text-muted-foreground group-hover:text-primary transition-colors" />
                            <span className="font-mono text-[10px] tracking-widest uppercase">
                                {t("全库密钥安全导出 (EXPORT_VAULT_JSON)")}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
