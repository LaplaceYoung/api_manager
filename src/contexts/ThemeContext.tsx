import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

/** 主题标识符 */
export type ThemeId = "cyber" | "vision" | "brutal" | "fluent" | "zen";

/** 主题元数据 */
export interface ThemeMeta {
    id: ThemeId;
    /** 显示名称 */
    name: string;
    /** 简短描述 */
    description: string;
    /** 预览色（主色 + 背景色） */
    preview: { primary: string; bg: string; text: string };
}

/** 5套主题的元数据注册表 */
export const THEMES: ThemeMeta[] = [
    {
        id: "cyber",
        name: "Cyber Deck",
        description: "赛博朋克硬核终端",
        preview: { primary: "#00ff41", bg: "#050505", text: "#f0f0f0" },
    },
    {
        id: "vision",
        name: "Vision Glass",
        description: "液态玻璃 · 空间计算",
        preview: { primary: "#a78bfa", bg: "#000000", text: "#f0f0f0" },
    },
    {
        id: "fluent",
        name: "Fluent Mica",
        description: "微软云母 · 原生质感",
        preview: { primary: "#60cdff", bg: "#202020", text: "#ffffff" },
    },
    {
        id: "brutal",
        name: "Retro Pop",
        description: "新粗野主义 · 硬边高对比",
        preview: { primary: "#3b82f6", bg: "#f0f0f0", text: "#000000" },
    },
    {
        id: "zen",
        name: "Zen Paper",
        description: "禅意纸墨 · 极致阅读",
        preview: { primary: "#37352f", bg: "#fafaf9", text: "#37352f" },
    },
];

interface ThemeContextType {
    theme: ThemeId;
    setTheme: (id: ThemeId) => void;
    themes: ThemeMeta[];
    panelAlpha: number;
    setPanelAlpha: (val: number) => void;
}

const STORAGE_KEY = "keyforge-theme";
const ALPHA_STORAGE_KEY = "keyforge-panel-alpha";
const DEFAULT_THEME: ThemeId = "cyber";

const ThemeContext = createContext<ThemeContextType>({
    theme: DEFAULT_THEME,
    setTheme: () => { },
    themes: THEMES,
    panelAlpha: 100,
    setPanelAlpha: () => { },
});

/** 主题提供器，管理 data-theme 属性和 localStorage 持久化 */
export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setThemeState] = useState<ThemeId>(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored && THEMES.some((t) => t.id === stored)) {
            return stored as ThemeId;
        }
        return DEFAULT_THEME;
    });

    const [panelAlpha, setPanelAlphaState] = useState<number>(() => {
        const stored = localStorage.getItem(ALPHA_STORAGE_KEY);
        if (stored && !isNaN(parseInt(stored))) {
            return parseInt(stored);
        }
        return 100;
    });

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem(STORAGE_KEY, theme);
    }, [theme]);

    useEffect(() => {
        document.documentElement.style.setProperty("--panel-alpha-multiplier", (panelAlpha / 100).toString());
        localStorage.setItem(ALPHA_STORAGE_KEY, panelAlpha.toString());
    }, [panelAlpha]);

    const setTheme = (id: ThemeId) => {
        if (THEMES.some((t) => t.id === id)) {
            setThemeState(id);
        }
    };

    return (
        <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES, panelAlpha, setPanelAlpha: setPanelAlphaState }}>
            {children}
        </ThemeContext.Provider>
    );
}

/** 获取当前主题状态和切换方法 */
export function useTheme() {
    return useContext(ThemeContext);
}
