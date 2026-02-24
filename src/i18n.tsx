import React, { createContext, useContext, useState, useEffect } from "react";

export type Language = "en" | "zh";

// Chinese Dictionary
const zhDict: Record<string, string> = {
    // App & Status
    "LOADING FORGE": "核心引擎加载中",
    "API Vault": "API 金库",
    "LOCAL::SECURE_STORAGE::HUB": "本地::安全存储::中枢",
    "LOCK_SYSTEM": "锁定系统",

    // Auth Views
    "SECURE_VAULT // LOCAL_NODE": "安全金库 // 本地节点",
    "System Initialization": "系统初始化",
    "Set master passphrase. This key encrypts all local data and cannot be recovered if lost.": "设置主密钥。此密钥将加密所有本地数据，遗失将无法恢复。",
    "Master Passphrase": "主密钥口令",
    "Confirm Passphrase": "确认密钥口令",
    "GENERATING_KEYS...": "密钥生成中...",
    "FORGE VAULT": "铸造金库",
    "Passphrases do not match": "两次输入的密钥口令不一致",
    "Passphrase must be at least 8 chars": "主密钥最少须为 8 个字符",

    "SYSTEM_LOCKED // AWAITING_DECRYPTION": "系统已锁定 // 等待解密",
    "Vault Authentication": "金库身份验证",
    "Enter master passphrase to unlock your secure local node.": "请输入主密钥以解除锁定并访问您的本地节点。",
    "Awaiting Decryption Sequence...": "等待解密序列...",
    "DECRYPTING...": "解密中...",
    "UNLOCK VAULT": "解开金库",
    "Vault unlocked": "金库已解除封锁",

    // DashboardView
    "Vault Keys": "金库密钥列表",
    "EXPORT_ENV": "导出环境配置",
    "NEW_KEY": "新建密钥",
    "IDENTITY // TAGS": "身份标识 // 自定义标记",
    "LINK_TEST // ACTION": "连通性测试 // 操作",
    "Valid": "有效",
    "Invalid": "无效",
    "Testing...": "测试中...",
    "Untested": "未测试",
    "PING": "连通测试",
    "COPY": "复制",
    "EDIT": "编辑",
    "DEL": "删除",
    "金库中尚无密钥，点击上方「新建密钥」开始铸造": "金库内部空空如也，点击上方「新建密钥」开始铸造。",

    // Dashboard form
    "Edit Key": "编辑配置",
    "Forge New Key": "铸造新密钥",
    "返回列表": "返回列表",
    "ENCRYPTING_TO_LOCAL_VAULT // ZERO_KNOWLEDGE_ARCHITECTURE": "加密写入本地存储 // 零知识架构",
    "服务提供商": "服务提供商",
    "识别别名 & 标签标记": "别名 & 标签标记",
    "例: Prod Web Server": "例如: 生产环境网关",
    "标签: Prod, AI": "例如: Prod, AI",
    "API Key 原文文本参数输入": "API 密钥明文输入区",
    "留空表示不修改原密钥": "当前为安全状态，留空表示不修改",
    "代理目标 URL (自定义或官方接口)": "代理目标 URL (自定义部署或官方接口)",
    "默认:": "默认:",
    "PROXY_ROUTE // 在三方工具(如Chatbox)中填此地址": "代理路由地址 // 在三方工具(如 Chatbox)中填入此地址",
    "KEY_PREFIX / ENV_VARIABLE / API_DOCS": "密钥前缀 / 环境变量 / 开发文档",
    "使用说明：在需配置 API 处的 API Key/密码 栏填写本平台随意分配的 KEY_ID (在列表点击获取)，并将请求目标设为上方 PROXY_ROUTE。": "核心用法演示：在需要填入 API Key 的第三方应用中，直接粘贴使用下方的代理路由地址，将上级页面中分配的 KEY_ID 填入接口的秘钥框即可。",
    "SAVE_CHANGES": "保存更改",
    "FORGE_KEY": "加密写入并创建",
    "API Key 不能为空": "API 密钥内容不能为空",
    "密钥已安全加密并存入金库": "密钥已安全加密并存入金库",
    "操作失败: ": "操作异常: ",
    "确定要永久删除此密钥吗？": "确定要彻底删除该密钥？此操作不可逆。",
    "此操作不可逆，密钥将被彻底抹除。": "警告：此操作不可挽回，所选凭证将从安全内存和数据库中擦除。",
    "取消": "取消",
    "密钥已删除": "指定密钥已被移除。",
    "删除失败: ": "移除异常: ",
    "连通性: ": "连通性状态: ",
    "有效": "有效",
    "无效": "无效",
    "Ping 测试失败: ": "连通测试异常: ",
    "密钥已安全复制 (30秒后自动擦除)": "密钥明文已被复制，系统将在 30 秒后进行擦除覆盖。",
    "提取密钥失败: ": "提取密钥异常: ",
    "已导出": "已处理并提取了",
    "条记录的 .env 至剪贴板": "条环境记录的备份数据至剪贴板",
    "导出失败: ": "数据导出异常: ",

    // Proxy Status View
    "LOCAL_PROXY_NODE": "本地代理节点",
    "ONLINE": "在线运转",
    "OFFLINE": "脱机休眠",
    "AWAITING_ACTIVATION": "等待外部激活指令",
    "ROUTING:": "当前路由映射:",
    "INITIALIZE_NODE": "启动本节点代理",
    "TERMINATE_NODE": "终止本节点代理",
    "Local Proxy Engine Activated": "本地代理引擎已平稳启动",
    "Local Proxy Engine Offline": "本地代理引擎已断开链路",
    "Failed to toggle proxy: ": "节点调度切换异常: ",

    // SettingsPanel
    "SYSTEM_ENVIRONMENT_CONFIG // TIER_1_ACCESS": "系统环境参数配置 // 第一权限层级",
    "UI_AESTHETICS (视觉配置)": "赛博美学滤镜",
    "GLOW_HUE": "辉光色相",
    "GLOW_INTENSITY": "光源强度",
    "MASTER_CYPHER_REKEY (修改主密钥)": "金库通行凭证重组",
    "CURRENT_PASSWORD": "验证当前通行凭证",
    "NEW_PASSWORD": "配置全新通行凭证",
    "UPDATE": "执行换发",
    "密码不能为空": "输入凭证不可为空。",
    "新密码太短 (至少6位)": "安全准则：新凭证最小长度需达到 6 位。",
    "系统主密钥已更换，底层数据已重加密": "系统验证通过，主密钥凭证已安全交接，历史数据被重新整编完毕。",
    "旧密码验证失败": "当前通行凭证验证失败。",
    "修改密码失败: ": "通行凭证交接异常: ",
    "DATA_VAULT_OPERATIONS (数据操作)": "底层数据操纵权限",
    "允许系统级粘贴 (PASTE)": "解锁系统剪贴板监听",
    "允许跨系统由剪贴板快速填充表单": "开放从外部快速填充输入框的功能权限",
    "ENABLED": "活跃并放行",
    "DISABLED": "阻断并受限",
    "全库密钥安全导出 (EXPORT_VAULT_JSON)": "导出为外部集成文本",
    "金库为空，无需导出": "底层无有效资料，已终止输出指令。",
    "全金库密钥已导出为 JSON 格式并复制至剪贴板": "金库全部明文载荷组装完毕，现已成功挂载至运行剪贴板",
    "导出数据失败: ": "文件出口程序发生异常: ",
};

// English Dictionary
const enDict: Record<string, string> = {
    // App & Status
    "LOADING FORGE": "LOADING FORGE CORE",
    "API Vault": "API Vault",
    "LOCAL::SECURE_STORAGE::HUB": "LOCAL::SECURE_STORAGE::HUB",
    "LOCK_SYSTEM": "LOCK SYSTEM",

    // Auth Views
    "SECURE_VAULT // LOCAL_NODE": "SECURE_VAULT // LOCAL_NODE",
    "System Initialization": "System Initialization",
    "Set master passphrase. This key encrypts all local data and cannot be recovered if lost.": "Set master passphrase. This key encrypts all local data and cannot be recovered if lost.",
    "Master Passphrase": "Master Passphrase",
    "Confirm Passphrase": "Confirm Passphrase",
    "GENERATING_KEYS...": "GENERATING KEYS...",
    "FORGE VAULT": "FORGE VAULT",
    "Passphrases do not match": "Passphrases do not match.",
    "Passphrase must be at least 8 chars": "Passphrase must be at least 8 characters.",

    "SYSTEM_LOCKED // AWAITING_DECRYPTION": "SYSTEM_LOCKED // AWAITING_DECRYPTION",
    "Vault Authentication": "Vault Authentication",
    "Enter master passphrase to unlock your secure local node.": "Enter master passphrase to unlock your secure local node.",
    "Awaiting Decryption Sequence...": "Awaiting Decryption Sequence...",
    "DECRYPTING...": "DECRYPTING...",
    "UNLOCK VAULT": "UNLOCK VAULT",
    "Vault unlocked": "Vault unlocked successfully.",

    // DashboardView
    "Vault Keys": "Vault Keys",
    "EXPORT_ENV": "EXPORT ENV",
    "NEW_KEY": "NEW KEY",
    "IDENTITY // TAGS": "IDENTITY // TAGS",
    "LINK_TEST // ACTION": "CONNECTIVITY // ACTION",
    "Valid": "Valid",
    "Invalid": "Invalid",
    "Testing...": "Testing...",
    "Untested": "Untested",
    "PING": "PING",
    "COPY": "COPY",
    "EDIT": "EDIT",
    "DEL": "DEL",
    "金库中尚无密钥，点击上方「新建密钥」开始铸造": "Vault is currently empty. Click 'NEW KEY' to forge a new token.",

    // Dashboard form
    "Edit Key": "Edit Configuration",
    "Forge New Key": "Forge New Key",
    "返回列表": "Return to Overview",
    "ENCRYPTING_TO_LOCAL_VAULT // ZERO_KNOWLEDGE_ARCHITECTURE": "ENCRYPTING_TO_LOCAL_VAULT // ZERO_KNOWLEDGE_ARCHITECTURE",
    "服务提供商": "Provider Identity",
    "识别别名 & 标签标记": "Alias & Identity Tags",
    "例: Prod Web Server": "e.g., Prod Web Gateway",
    "标签: Prod, AI": "Tags e.g., Prod, AI",
    "API Key 原文文本参数输入": "API Key Plaintext Source",
    "留空表示不修改原密钥": "Stored safely. Leave empty to keep unmodified.",
    "代理目标 URL (自定义或官方接口)": "Proxy Target URL (Custom or Official Endpoint)",
    "默认:": "Default:",
    "PROXY_ROUTE // 在三方工具(如Chatbox)中填此地址": "PROXY_ROUTE // Enter this URL in third-party clients",
    "KEY_PREFIX / ENV_VARIABLE / API_DOCS": "KEY_PREFIX / ENV_VARIABLE / API_DOCS",
    "使用说明：在需配置 API 处的 API Key/密码 栏填写本平台随意分配的 KEY_ID (在列表点击获取)，并将请求目标设为上方 PROXY_ROUTE。": "Quick Usage: In your target application (e.g. ChatGPT clients), set the target endpoint to the PROXY_ROUTE above, and paste your copied KEY_ID into the application's API Key/Password field.",
    "SAVE_CHANGES": "SAVE CHANGES",
    "FORGE_KEY": "ENCRYPT & FORGE",
    "API Key 不能为空": "API Key source cannot be empty.",
    "密钥已安全加密并存入金库": "API Key has been encrypted and secured in the vault.",
    "操作失败: ": "Operation failed: ",
    "确定要永久删除此密钥吗？": "Are you sure you want to permanently delete this key?",
    "此操作不可逆，密钥将被彻底抹除。": "WARNING: This irreversible action will wipe the designated token from secure memory.",
    "取消": "CANCEL",
    "密钥已删除": "Key successfully eliminated.",
    "删除失败: ": "Deletion error: ",
    "连通性: ": "Connectivity: ",
    "有效": "Valid",
    "无效": "Invalid",
    "Ping 测试失败: ": "Ping test failed: ",
    "密钥已安全复制 (30秒后自动擦除)": "Plaintext copied securely. It will be erased from the clipboard in 30 seconds.",
    "提取密钥失败: ": "Data extraction failed: ",
    "已导出": "Successfully exported ",
    "条记录的 .env 至剪贴板": " environment record(s) to the clipboard.",
    "导出失败: ": "Export operation intercepted: ",

    // Proxy Status View
    "LOCAL_PROXY_NODE": "LOCAL_PROXY_NODE",
    "ONLINE": "ONLINE",
    "OFFLINE": "OFFLINE",
    "AWAITING_ACTIVATION": "AWAITING CONFIGURATION",
    "ROUTING:": "ROUTING:",
    "INITIALIZE_NODE": "INITIALIZE NODE",
    "TERMINATE_NODE": "TERMINATE NODE",
    "Local Proxy Engine Activated": "Local Proxy Engine successfully deployed.",
    "Local Proxy Engine Offline": "Local Proxy Engine is now dormant.",
    "Failed to toggle proxy: ": "Node transition failure: ",

    // SettingsPanel
    "SYSTEM_ENVIRONMENT_CONFIG // TIER_1_ACCESS": "SYSTEM_ENVIRONMENT_CONFIG // TIER_1_ACCESS",
    "UI_AESTHETICS (视觉配置)": "UI_AESTHETICS",
    "GLOW_HUE": "GLOW_HUE",
    "GLOW_INTENSITY": "GLOW_INTENSITY",
    "MASTER_CYPHER_REKEY (修改主密钥)": "MASTER_CYPHER_REKEY",
    "CURRENT_PASSWORD": "CURRENT_PASSPHRASE",
    "NEW_PASSWORD": "NEW_PASSPHRASE",
    "UPDATE": "UPDATE_CYPHER",
    "密码不能为空": "Passphrase fields cannot be empty.",
    "新密码太短 (至少6位)": "Security protocol: New passphrase must exceed 6 characters.",
    "系统主密钥已更换，底层数据已重加密": "Success: Master cypher updated and vault payload re-encrypted.",
    "旧密码验证失败": "Authentication failed: Current passphrase incorrect.",
    "修改密码失败: ": "Cypher update halted: ",
    "DATA_VAULT_OPERATIONS (数据操作)": "DATA_VAULT_OPERATIONS",
    "允许系统级粘贴 (PASTE)": "ALLOW_SYSTEM_CLIPBOARD_PASTE",
    "允许跨系统由剪贴板快速填充表单": "Bypass security to allow external clipboard pasting into forms.",
    "ENABLED": "ENABLED",
    "DISABLED": "DISABLED",
    "全库密钥安全导出 (EXPORT_VAULT_JSON)": "EXPORT_VAULT_JSON",
    "金库为空，无需导出": "Vault is empty. Operation aborted.",
    "全金库密钥已导出为 JSON 格式并复制至剪贴板": "Vault payload successfully bundled and injected into your clipboard.",
    "导出数据失败: ": "Payload bundling failed: "
};

interface I18nContextType {
    lang: Language;
    setLang: (lang: Language) => void;
    t: (key: string, variables?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: React.ReactNode }) {
    const [lang, setLang] = useState<Language>(() => (localStorage.getItem("app-lang") as Language) || "zh");

    useEffect(() => {
        localStorage.setItem("app-lang", lang);
        // Add lang class to document to handle any specific global CSS if needed (optional)
        document.documentElement.lang = lang;
    }, [lang]);

    const t = (key: string, variables?: Record<string, string | number>) => {
        const dict = lang === "en" ? enDict : zhDict;
        let text = dict[key] || key;
        if (variables) {
            Object.keys(variables).forEach(k => {
                text = text.replace(`{${k}}`, String(variables[k]));
            });
        }
        return text;
    };

    return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
    const context = useContext(I18nContext);
    if (!context) throw new Error("useI18n must be used within I18nProvider");
    return context;
}
