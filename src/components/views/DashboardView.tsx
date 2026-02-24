import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { ShieldCheck, Plus, Send, Copy, Zap, KeyRound, ExternalLink, Pencil, Trash2, Power, Server, AlertTriangle } from "lucide-react";
import { CustomSelect } from "../ui/CustomSelect";
import { CustomCheckbox } from "../ui/CustomCheckbox";
import { useToast } from "../ui/Toast";
import { useI18n } from "../../i18n";
// 精美徽标组件
const Badge = ({ children, variant = "default" }: { children: React.ReactNode, variant?: string }) => {
    const styles: Record<string, string> = {
        default: "bg-white/5 text-zinc-200 border-white/10",
        success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        destructive: "bg-red-500/10 text-red-400 border-red-500/20",
        info: "bg-cyan-500/10 text-cyan-300 border-cyan-500/20",
    };
    return (
        <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider transition-all duration-200 hover:scale-105 ${styles[variant] || styles.default}`}>
            {children}
        </span>
    );
};

// 提供商配色映射
const providerColors: Record<string, string> = {
    OpenAI: "bg-emerald-500/15 text-emerald-400",
    Anthropic: "bg-orange-500/15 text-orange-400",
    DeepSeek: "bg-blue-500/15 text-blue-400",
    Google: "bg-yellow-500/15 text-yellow-400",
    Groq: "bg-purple-500/15 text-purple-400",
    Mistral: "bg-cyan-500/15 text-cyan-400",
    Cohere: "bg-pink-500/15 text-pink-400",
    Perplexity: "bg-indigo-500/15 text-indigo-400",
    SiliconFlow: "bg-sky-500/15 text-sky-400",
    Volcengine: "bg-rose-500/15 text-rose-400",
    NVIDIA: "bg-lime-500/15 text-lime-400",
    Other: "bg-zinc-500/15 text-zinc-400",
};

const PROVIDER_OPTIONS = [
    { value: "OpenAI", label: "OpenAI" },
    { value: "Anthropic", label: "Anthropic (Claude)" },
    { value: "DeepSeek", label: "DeepSeek" },
    { value: "Google", label: "Google (Gemini)" },
    { value: "SiliconFlow", label: "硅基流动 (SiliconFlow)" },
    { value: "Volcengine", label: "火山引擎 (Volcengine)" },
    { value: "NVIDIA", label: "NVIDIA NIM" },
    { value: "Groq", label: "Groq" },
    { value: "Mistral", label: "Mistral AI" },
    { value: "Cohere", label: "Cohere" },
    { value: "Perplexity", label: "Perplexity" },
    { value: "Other", label: "Custom / Other" },
];

// 提供商路由注册表：每个提供商的 API 地址、路径、密钥格式、调用示例
interface ProviderRouting {
    label: string;
    baseUrl: string;
    endpoint: string;
    keyPrefix: string;
    envKey: string;
    docUrl: string;
    curlExample: string;
}

const PROVIDER_REGISTRY: Record<string, ProviderRouting> = {
    OpenAI: {
        label: "OpenAI",
        baseUrl: "https://api.openai.com",
        endpoint: "/v1/chat/completions",
        keyPrefix: "sk-",
        envKey: "OPENAI_API_KEY",
        docUrl: "https://platform.openai.com/docs",
        curlExample: `curl -X POST https://api.openai.com/v1/chat/completions \\
  -H "Authorization: Bearer sk-..." \\
  -H "Content-Type: application/json" \\
  -d '{"model":"gpt-4o","messages":[{"role":"user","content":"Hello"}]}'`,
    },
    Anthropic: {
        label: "Anthropic",
        baseUrl: "https://api.anthropic.com",
        endpoint: "/v1/messages",
        keyPrefix: "sk-ant-",
        envKey: "ANTHROPIC_API_KEY",
        docUrl: "https://docs.anthropic.com",
        curlExample: `curl -X POST https://api.anthropic.com/v1/messages \\
  -H "x-api-key: sk-ant-..." \\
  -H "anthropic-version: 2023-06-01" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"claude-sonnet-4-20250514","max_tokens":1024,"messages":[{"role":"user","content":"Hello"}]}'`,
    },
    DeepSeek: {
        label: "DeepSeek",
        baseUrl: "https://api.deepseek.com",
        endpoint: "/chat/completions",
        keyPrefix: "sk-",
        envKey: "DEEPSEEK_API_KEY",
        docUrl: "https://platform.deepseek.com/docs",
        curlExample: `curl -X POST https://api.deepseek.com/chat/completions \\
  -H "Authorization: Bearer sk-..." \\
  -H "Content-Type: application/json" \\
  -d '{"model":"deepseek-chat","messages":[{"role":"user","content":"Hello"}]}'`,
    },
    Google: {
        label: "Google",
        baseUrl: "https://generativelanguage.googleapis.com",
        endpoint: "/v1beta/models/{model}:generateContent",
        keyPrefix: "AIza",
        envKey: "GOOGLE_API_KEY",
        docUrl: "https://ai.google.dev/docs",
        curlExample: `curl -X POST "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=AIza..." \\
  -H "Content-Type: application/json" \\
  -d '{"contents":[{"parts":[{"text":"Hello"}]}]}'`,
    },
    SiliconFlow: {
        label: "硅基流动",
        baseUrl: "https://api.siliconflow.cn",
        endpoint: "/v1/chat/completions",
        keyPrefix: "sk-",
        envKey: "SILICONFLOW_API_KEY",
        docUrl: "https://docs.siliconflow.cn",
        curlExample: `curl -X POST https://api.siliconflow.cn/v1/chat/completions \\
  -H "Authorization: Bearer sk-..." \\
  -H "Content-Type: application/json" \\
  -d '{"model":"Qwen/Qwen2.5-72B-Instruct","messages":[{"role":"user","content":"Hello"}]}'`,
    },
    Volcengine: {
        label: "火山引擎",
        baseUrl: "https://ark.cn-beijing.volces.com/api",
        endpoint: "/v3/chat/completions",
        keyPrefix: "",
        envKey: "ARK_API_KEY",
        docUrl: "https://www.volcengine.com/docs/82379",
        curlExample: `curl -X POST https://ark.cn-beijing.volces.com/api/v3/chat/completions \\
  -H "Authorization: Bearer <ARK_API_KEY>" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"<endpoint-id>","messages":[{"role":"user","content":"Hello"}]}'`,
    },
    NVIDIA: {
        label: "NVIDIA NIM",
        baseUrl: "https://integrate.api.nvidia.com",
        endpoint: "/v1/chat/completions",
        keyPrefix: "nvapi-",
        envKey: "NVIDIA_API_KEY",
        docUrl: "https://build.nvidia.com/docs",
        curlExample: `curl -X POST https://integrate.api.nvidia.com/v1/chat/completions \\
  -H "Authorization: Bearer nvapi-..." \\
  -H "Content-Type: application/json" \\
  -d '{"model":"meta/llama-3.1-405b-instruct","messages":[{"role":"user","content":"Hello"}]}'`,
    },
    Groq: {
        label: "Groq",
        baseUrl: "https://api.groq.com/openai",
        endpoint: "/v1/chat/completions",
        keyPrefix: "gsk_",
        envKey: "GROQ_API_KEY",
        docUrl: "https://console.groq.com/docs",
        curlExample: `curl -X POST https://api.groq.com/openai/v1/chat/completions \\
  -H "Authorization: Bearer gsk_..." \\
  -H "Content-Type: application/json" \\
  -d '{"model":"llama-3.3-70b-versatile","messages":[{"role":"user","content":"Hello"}]}'`,
    },
    Mistral: {
        label: "Mistral",
        baseUrl: "https://api.mistral.ai",
        endpoint: "/v1/chat/completions",
        keyPrefix: "",
        envKey: "MISTRAL_API_KEY",
        docUrl: "https://docs.mistral.ai",
        curlExample: `curl -X POST https://api.mistral.ai/v1/chat/completions \\
  -H "Authorization: Bearer ..." \\
  -H "Content-Type: application/json" \\
  -d '{"model":"mistral-large-latest","messages":[{"role":"user","content":"Hello"}]}'`,
    },
    Cohere: {
        label: "Cohere",
        baseUrl: "https://api.cohere.com",
        endpoint: "/v2/chat",
        keyPrefix: "",
        envKey: "COHERE_API_KEY",
        docUrl: "https://docs.cohere.com",
        curlExample: `curl -X POST https://api.cohere.com/v2/chat \\
  -H "Authorization: Bearer ..." \\
  -H "Content-Type: application/json" \\
  -d '{"model":"command-r-plus","messages":[{"role":"user","content":"Hello"}]}'`,
    },
    Perplexity: {
        label: "Perplexity",
        baseUrl: "https://api.perplexity.ai",
        endpoint: "/chat/completions",
        keyPrefix: "pplx-",
        envKey: "PERPLEXITY_API_KEY",
        docUrl: "https://docs.perplexity.ai",
        curlExample: `curl -X POST https://api.perplexity.ai/chat/completions \\
  -H "Authorization: Bearer pplx-..." \\
  -H "Content-Type: application/json" \\
  -d '{"model":"sonar-pro","messages":[{"role":"user","content":"Hello"}]}'`,
    },
};

interface ApiKeyRecord {
    id: string;
    provider: string;
    name: string;
    tags: string;
    masked_key: string;
    is_active: number;
    created_at: number;
    last_ping_status?: 'valid' | 'invalid' | 'testing' | 'unverified';
    base_url?: string;
}

export function DashboardView() {
    const { t } = useI18n();
    const [keys, setKeys] = useState<ApiKeyRecord[]>([]);
    const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingKeyId, setEditingKeyId] = useState<string | null>(null);
    const [deletingKeyId, setDeletingKeyId] = useState<string | null>(null);
    const { toast } = useToast();

    // 表单状态
    const [provider, setProvider] = useState("OpenAI");
    const [name, setName] = useState("");
    const [keyOriginal, setKeyOriginal] = useState("");
    const [tags, setTags] = useState("");
    const [baseUrl, setBaseUrl] = useState("");

    // Proxy Status
    const [proxyActive, setProxyActive] = useState(false);
    const [localIp, setLocalIp] = useState("127.0.0.1");

    const loadKeys = async () => {
        try {
            const data: ApiKeyRecord[] = await invoke("fetch_api_keys");
            setKeys(data);
        } catch (e) {
            console.error("Failed to load keys", e);
        }
    };

    const loadProxyStatus = async () => {
        try {
            const active = await invoke<boolean>("get_proxy_status");
            setProxyActive(active);
            const ip = await invoke<string>("get_local_ip");
            setLocalIp(ip);
        } catch (e) {
            console.error("Failed to load proxy status", e);
        }
    };

    useEffect(() => {
        loadKeys();
        loadProxyStatus();
    }, []);

    const toggleProxy = async () => {
        try {
            const nextState = !proxyActive;
            await invoke("set_proxy_status", { active: nextState });
            setProxyActive(nextState);
            toast(t(nextState ? "Local Proxy Engine Activated" : "Local Proxy Engine Offline"), nextState ? "success" : "info");
        } catch (e) {
            toast(t("Failed to toggle proxy: ") + e, "error");
        }
    };

    const toggleSelection = (id: string) => {
        setSelectedKeys(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleAll = () => {
        if (selectedKeys.size === keys.length) {
            setSelectedKeys(new Set());
        } else {
            setSelectedKeys(new Set(keys.map(k => k.id)));
        }
    };

    const handleCopy = async (id: string, keyName: string) => {
        try {
            const plaintext = await invoke<string>("get_api_key_plaintext", { id });
            const { writeText, readText } = await import('@tauri-apps/plugin-clipboard-manager');
            await writeText(plaintext);
            toast(`${keyName} ${t("密钥已安全复制 (30秒后自动擦除)")}`, "success");
            setTimeout(async () => {
                try {
                    const currentText = await readText();
                    if (currentText === plaintext) {
                        await writeText("");
                    }
                } catch { }
            }, 30000);
        } catch (e) {
            toast(t("提取密钥失败: ") + e, "error");
        }
    };

    const handleExportEnv = async () => {
        if (selectedKeys.size === 0) return;
        try {
            let envContent = "# Generated by KeyForge\n";
            for (const id of selectedKeys) {
                const k = keys.find(x => x.id === id);
                if (!k) continue;
                const plaintext = await invoke<string>("get_api_key_plaintext", { id });
                let envKey = `${k.provider.toUpperCase()}_API_KEY`;
                switch (k.provider.toLowerCase()) {
                    case "openai": envKey = "OPENAI_API_KEY"; break;
                    case "anthropic": envKey = "ANTHROPIC_API_KEY"; break;
                    case "deepseek": envKey = "DEEPSEEK_API_KEY"; break;
                    case "google": envKey = "GOOGLE_API_KEY"; break;
                    case "siliconflow": envKey = "SILICONFLOW_API_KEY"; break;
                    case "volcengine": envKey = "ARK_API_KEY"; break;
                    case "nvidia": envKey = "NVIDIA_API_KEY"; break;
                }
                envContent += `${envKey}="${plaintext}"\n`;
            }
            const { writeText } = await import('@tauri-apps/plugin-clipboard-manager');
            await writeText(envContent);
            toast(`${t("已导出")}${selectedKeys.size}${t("条记录的 .env 至剪贴板")}`, "success");
            setSelectedKeys(new Set());
        } catch (e) {
            toast(t("导出失败: ") + e, "error");
        }
    };

    const handlePing = async (id: string, prov: string) => {
        setKeys(prev => prev.map(k => k.id === id ? { ...k, last_ping_status: "testing" as const } : k));
        try {
            const status = await invoke<string>("ping_api_key", { id, provider: prov });
            setKeys(prev => prev.map(k => k.id === id ? { ...k, last_ping_status: status as any } : k));
            toast(`${prov} ${t("连通性: ")}${t(status === 'valid' ? '有效' : '无效')}`, status === 'valid' ? "success" : "error");
        } catch (e) {
            setKeys(prev => prev.map(k => k.id === id ? { ...k, last_ping_status: "invalid" as const } : k));
            toast(t("Ping 测试失败: ") + e, "error");
        }
    };

    const handleSaveKey = async () => {
        try {
            if (editingKeyId) {
                await invoke("update_api_key", {
                    id: editingKeyId,
                    provider,
                    name,
                    tags,
                    newKey: keyOriginal ? keyOriginal : null,
                    baseUrl: baseUrl ? baseUrl : null
                });
                toast(t("密钥已更新"), "success");
            } else {
                if (!keyOriginal) { toast(t("API Key 不能为空"), "error"); return; }
                await invoke("add_api_key", { provider, name, keyOriginal, tags, baseUrl: baseUrl ? baseUrl : null });
                toast(t("密钥已安全加密并存入金库"), "success");
            }
            setIsFormOpen(false);
            setProvider("OpenAI"); setName(""); setKeyOriginal(""); setTags(""); setBaseUrl(""); setEditingKeyId(null);
            loadKeys();
        } catch (e) {
            toast(t("操作失败: ") + e, "error");
        }
    };

    const handleDelete = (id: string) => {
        setDeletingKeyId(id);
    };

    const confirmDelete = async () => {
        if (!deletingKeyId) return;
        const id = deletingKeyId;
        try {
            await invoke("delete_api_key", { id });
            toast(t("密钥已删除"), "success");
            setSelectedKeys(prev => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
            loadKeys();
        } catch (e) {
            toast(t("删除失败: ") + e, "error");
        } finally {
            setDeletingKeyId(null);
        }
    };

    const openAddForm = () => {
        setEditingKeyId(null);
        setProvider("OpenAI");
        setName("");
        setKeyOriginal("");
        setTags("");
        setBaseUrl("");
        setIsFormOpen(true);
    };

    const openEditForm = (k: ApiKeyRecord) => {
        setEditingKeyId(k.id);
        setProvider(k.provider);
        setName(k.name);
        setKeyOriginal(""); // 编辑时不显示明文
        setTags(k.tags);
        setBaseUrl(k.base_url || "");
        setIsFormOpen(true);
    };

    // 新建/编辑密钥与路由信息视图
    if (isFormOpen) {
        return (
            <div className="animate-in fade-in zoom-in-95 duration-500 max-w-4xl mx-auto mt-6 space-y-6 pb-20">
                <div className="flex justify-between items-center glass-panel px-6 py-4" style={{ borderRadius: 'var(--card-radius)' }}>
                    <h2 className="text-xl font-display font-bold text-foreground tracking-widest uppercase flex items-center gap-3">
                        <Zap size={22} className="text-primary" />
                        {editingKeyId ? t("Edit Key") : t("Forge New Key")}
                    </h2>
                    <Button variant="outline" onClick={() => setIsFormOpen(false)}
                        className="border-border text-muted-foreground hover:bg-secondary hover:text-foreground transition-all font-mono text-xs uppercase tactile-btn">
                        {t("返回列表")}
                    </Button>
                </div>

                <Card className="glass-panel text-foreground overflow-hidden relative border border-primary/20 glow-border" style={{ borderRadius: 'var(--card-radius)' }}>
                    <CardHeader className="relative z-10 border-b border-border pb-5">
                        <CardDescription className="text-muted-foreground font-mono text-xs">
                            {t("ENCRYPTING_TO_LOCAL_VAULT // ZERO_KNOWLEDGE_ARCHITECTURE")}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-6 relative z-10">
                        {/* 左侧表单部分 */}
                        <div className="grid grid-cols-2 gap-5">
                            <div className="space-y-2">
                                <Label className="text-foreground/80 text-xs uppercase tracking-wider font-semibold">{t("服务提供商")}</Label>
                                <CustomSelect options={PROVIDER_OPTIONS} value={provider} onChange={setProvider} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-foreground/80 text-xs uppercase tracking-wider font-semibold">{t("识别别名 & 标签标记")}</Label>
                                <div className="flex gap-2">
                                    <Input placeholder={t("例: Prod Web Server")} value={name} onChange={e => setName(e.target.value)}
                                        className={`border-border backdrop-blur-md focus:border-primary/50 transition-all text-foreground flex-1 bg-card/50`} />
                                    <Input placeholder={t("标签: Prod, AI")} value={tags} onChange={e => setTags(e.target.value)}
                                        className={`border-border backdrop-blur-md focus:border-primary/50 transition-all text-foreground w-1/3 bg-card/50`} />
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-5">
                            <div className="space-y-2">
                                <Label className="text-foreground/80 text-xs uppercase tracking-wider font-semibold">{t("API Key 原文文本参数输入")}</Label>
                                <Input type="password" placeholder={editingKeyId ? t("留空表示不修改原密钥") : "sk-..."} value={keyOriginal}
                                    onChange={e => setKeyOriginal(e.target.value)}
                                    className={`border-border backdrop-blur-md focus:border-primary/50 transition-all font-mono text-foreground placeholder:text-muted-foreground/50 bg-card/50`} />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-foreground/80 text-xs uppercase tracking-wider font-semibold flex justify-between items-center">
                                    <span>{t("代理目标 URL (自定义或官方接口)")}</span>
                                    {PROVIDER_REGISTRY[provider] && (
                                        <span className="text-[10px] text-muted-foreground lowercase font-normal">{t("默认:")} {PROVIDER_REGISTRY[provider].baseUrl}</span>
                                    )}
                                </Label>
                                <Input placeholder={PROVIDER_REGISTRY[provider]?.baseUrl || "https://..."} value={baseUrl}
                                    onChange={e => setBaseUrl(e.target.value)}
                                    className={`border-border backdrop-blur-md focus:border-primary/50 transition-all font-mono text-foreground placeholder:text-muted-foreground/50 bg-card/50`} />
                            </div>
                        </div>

                        {/* Dynamic Info / Sub Info Panel */}
                        {PROVIDER_REGISTRY[provider] && (() => {
                            const p = PROVIDER_REGISTRY[provider];
                            return (
                                <div className={`p-4 border rounded-lg space-y-4 bg-muted/30 border-border`}>
                                    <div className="flex flex-col md:flex-row gap-5">
                                        <div className="flex-1 space-y-2">
                                            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">{t("PROXY_ROUTE // 在三方工具(如Chatbox)中填此地址")}</p>
                                            <div className={`flex items-center gap-3 p-3 rounded-md border border-primary/30 hover:border-primary/50 transition-colors cursor-pointer group/route bg-background/50 hover:bg-background/80`}
                                                onClick={() => { navigator.clipboard.writeText(`http://127.0.0.1:8080${p.endpoint}`); toast(`${p.label} Proxy Route Copied`, "success"); }}>
                                                <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_var(--primary)]" />
                                                <span className="font-mono text-primary text-[13px] flex-1 group-hover/route:text-foreground transition-colors truncate">
                                                    http://127.0.0.1:8080{p.endpoint}
                                                </span>
                                                <Copy size={14} className="text-muted-foreground group-hover/route:text-primary transition-colors shrink-0" />
                                            </div>
                                        </div>
                                        <div className="flex-1 space-y-2">
                                            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground">{t("KEY_PREFIX / ENV_VARIABLE / API_DOCS")}</p>
                                            <div className="flex gap-2 h-[42px]">
                                                <div className={`px-3 flex items-center rounded-md text-xs font-mono text-muted-foreground border border-border whitespace-nowrap bg-card/50`}>
                                                    {p.keyPrefix || "(custom)"}
                                                </div>
                                                <div className={`px-3 flex items-center rounded-md text-xs font-mono text-accent border border-accent/20 flex-1 justify-center whitespace-nowrap overflow-hidden text-ellipsis bg-card/50`}>
                                                    {p.envKey}
                                                </div>
                                                <a href={p.docUrl} target="_blank" rel="noopener noreferrer"
                                                    className={`px-3 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground border border-border transition-colors bg-card/50 hover:bg-card/80`}
                                                    title="Documentation">
                                                    <ExternalLink size={14} />
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-[11px] font-mono text-muted-foreground flex items-start gap-2">
                                        <ShieldCheck size={14} className="text-primary mt-0.5 shrink-0" />
                                        <span>
                                            {t("使用说明：在需配置 API 处的 API Key/密码 栏填写本平台随意分配的 KEY_ID (在列表点击获取)，并将请求目标设为上方 PROXY_ROUTE。")}
                                        </span>
                                    </div>
                                </div>
                            );
                        })()}

                        <div className="pt-4 flex gap-3 justify-end border-t border-border mt-6">
                            <Button onClick={handleSaveKey}
                                className="bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 hover:text-primary font-mono font-bold tracking-widest uppercase transition-all tactile-btn rounded-md px-8 py-6 h-auto">
                                <Zap size={16} className="mr-2" /> {editingKeyId ? t("SAVE_CHANGES") : t("FORGE_KEY")}
                            </Button>
                        </div>


                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            {/* 顶部操作栏 */}
            <div className="flex justify-between items-center glass-panel px-6 py-4" style={{ borderRadius: 'var(--card-radius)' }}>
                <div className="flex items-center gap-4">
                    <h2 className="text-xl font-display font-bold text-foreground tracking-widest uppercase flex items-center gap-3">
                        <ShieldCheck size={22} className="text-primary" />
                        {t("Vault Keys")}
                    </h2>
                    {selectedKeys.size > 0 && (
                        <Button variant="outline" size="sm"
                            className="h-8 bg-accent/10 border-accent/30 text-accent font-mono text-xs uppercase hover:bg-accent/20 transition-all animate-in fade-in zoom-in-90 duration-200 tactile-btn"
                            onClick={handleExportEnv}>
                            {t("EXPORT_ENV")} ({selectedKeys.size})
                        </Button>
                    )}
                </div>
                <Button onClick={openAddForm}
                    className="bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 font-mono text-xs uppercase tracking-widest tactile-btn transition-all">
                    <Plus size={16} className="mr-2" /> {t("NEW_KEY")}
                </Button>
            </div>

            <div className={`glass-panel p-5 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 transition-all duration-500 animate-in fade-in slide-in-from-bottom-2 ${proxyActive ? 'border-primary/50 shadow-[0_0_30px_var(--glow-color)]' : 'border-border opacity-80'}`} style={{ borderRadius: 'var(--card-radius)' }}>
                <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-lg flex flex-shrink-0 items-center justify-center transform transition-all duration-500 ${proxyActive ? 'bg-primary/20 text-primary core-breathing shadow-[0_0_15px_var(--glow-color)]' : 'bg-card/50 text-muted-foreground'}`}>
                        <Server size={24} />
                    </div>
                    <div>
                        <h3 className="text-foreground font-display font-bold tracking-widest uppercase flex items-center gap-3">
                            {t("LOCAL_PROXY_NODE")}
                            <span className={`text-[10px] px-2 py-0.5 rounded-sm font-mono border ${proxyActive ? 'bg-primary/20 text-primary border-primary/30' : 'bg-card/50 text-muted-foreground border-border'}`}>
                                {proxyActive ? t("ONLINE") : t("OFFLINE")}
                            </span>
                        </h3>
                        <p className="text-xs font-mono text-muted-foreground mt-1.5 flex items-center gap-2">
                            {proxyActive ? (
                                <>
                                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                                    <span>{t("ROUTING:")} http://{localIp}:8080</span>
                                </>
                            ) : t("AWAITING_ACTIVATION")}
                        </p>
                    </div>
                </div>

                <Button
                    onClick={toggleProxy}
                    variant="outline"
                    className={`h-11 px-8 font-mono text-[11px] font-bold tracking-[0.2em] uppercase transition-all duration-300 tactile-btn flex-shrink-0 ${proxyActive ? 'bg-destructive/10 text-destructive border-transparent hover:border-destructive/30 hover:bg-destructive/20' : 'bg-primary/10 text-primary border-transparent hover:border-primary/30 hover:bg-primary/20'}`}
                >
                    <Power size={14} className="mr-2.5" />
                    {proxyActive ? t("TERMINATE_NODE") : t("INITIALIZE_NODE")}
                </Button>
            </div>

            {/* 密钥列表 */}
            <div className="space-y-3 mt-8">
                <div className="flex items-center gap-4 px-4 pb-2 border-b border-border text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-widest">
                    <CustomCheckbox checked={keys.length > 0 && selectedKeys.size === keys.length} onChange={toggleAll} />
                    <span className="flex-1">{t("IDENTITY // TAGS")}</span>
                    <span className="w-32 text-center">{t("LINK_TEST // ACTION")}</span>
                </div>
                <div className="space-y-1">
                    {keys.map((k, i) => (
                        <div
                            key={k.id}
                            className="flex items-center gap-3 px-4 py-2.5 rounded-sm border border-transparent glass-panel-sharp
                                hover:border-primary/20 hover:bg-white/[0.02] transition-colors duration-200 group/row animate-in fade-in slide-in-from-bottom-2"
                            style={{ animationDelay: `${i * 30}ms` }}
                        >
                            <CustomCheckbox checked={selectedKeys.has(k.id)} onChange={() => toggleSelection(k.id)} />
                            <div className="flex-1 flex items-center gap-3 min-w-0 pr-4">
                                <div className="flex items-center gap-2 flex-wrap min-w-[30%]">
                                    <span className={`w-5 h-5 rounded-[4px] flex items-center justify-center text-[9px] font-bold ${providerColors[k.provider] || providerColors.Other}`}>{k.provider.charAt(0)}</span>
                                    <span className="font-display font-semibold text-foreground tracking-wide text-sm">{k.name}</span>

                                    {/* 状态指示灯 */}
                                    {k.last_ping_status === 'valid' && (
                                        <div className="ml-1 w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)] animate-pulse" title="Valid" />
                                    )}
                                    {k.last_ping_status === 'invalid' && (
                                        <div className="ml-1 w-1.5 h-1.5 rounded-full bg-destructive shadow-[0_0_8px_var(--destructive)]" title="Invalid" />
                                    )}
                                    {k.last_ping_status === 'testing' && (
                                        <div className="ml-1 w-2 h-2 rounded-full border border-accent/60 border-t-accent animate-spin" title="Testing..." />
                                    )}
                                    {(!k.last_ping_status || k.last_ping_status === 'unverified') && (
                                        <div className="ml-1 w-1.5 h-1.5 rounded-full bg-zinc-700" title="Untested" />
                                    )}
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <Badge>{k.provider}</Badge>
                                    {k.tags.includes('Prod') && <Badge variant="destructive">Prod</Badge>}
                                    {k.tags.includes('Dev') && <Badge variant="success">Dev</Badge>}
                                </div>

                                <div className="font-mono text-[11px] text-muted-foreground tracking-[0.15em] truncate ml-auto">{k.masked_key}</div>
                            </div>

                            <div className="flex items-center gap-1 opacity-0 group-hover/row:opacity-100 transition-opacity">
                                <Button variant="outline" size="sm"
                                    className="h-7 text-[9px] font-mono font-bold tracking-widest uppercase border-transparent text-muted-foreground hover:border-primary/20 hover:text-primary hover:bg-primary/5 transition-all tactile-btn px-2"
                                    onClick={() => handlePing(k.id, k.provider)}>
                                    <Send size={10} className="mr-1" /> {t("PING")}
                                </Button>
                                <Button variant="outline" size="sm"
                                    className="h-7 text-[9px] font-mono font-bold tracking-widest uppercase border-transparent text-muted-foreground hover:border-accent/20 hover:text-accent hover:bg-accent/5 transition-all tactile-btn px-2"
                                    onClick={() => handleCopy(k.id, k.name)}>
                                    <Copy size={10} className="mr-1" /> {t("COPY")}
                                </Button>
                                <Button variant="outline" size="sm"
                                    className="h-7 text-[9px] font-mono font-bold tracking-widest uppercase border-transparent text-muted-foreground hover:border-amber-500/20 hover:text-amber-400 hover:bg-amber-500/5 transition-all tactile-btn px-2"
                                    onClick={() => openEditForm(k)}>
                                    <Pencil size={10} className="mr-1" /> {t("EDIT")}
                                </Button>
                                <Button variant="outline" size="sm"
                                    className="h-7 text-[9px] font-mono font-bold tracking-widest uppercase border-transparent text-muted-foreground hover:border-red-500/20 hover:text-red-400 hover:bg-red-500/5 transition-all tactile-btn px-2"
                                    onClick={() => handleDelete(k.id)}>
                                    <Trash2 size={10} className="mr-1" /> {t("DEL")}
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
                {keys.length === 0 && (
                    <div className="text-center py-16 text-muted-foreground space-y-3">
                        <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center bg-card/50`}>
                            <KeyRound size={28} className="text-muted-foreground" />
                        </div>
                        <p className="text-sm">{t("金库中尚无密钥，点击上方「新建密钥」开始铸造")}</p>
                    </div>
                )}
            </div>

            {/* Custom Delete Confirmation Modal */}
            {deletingKeyId && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="glass-panel max-w-sm w-full p-6 space-y-6 animate-in zoom-in-95 duration-200 border-destructive/20" style={{ borderRadius: 'var(--card-radius)' }}>
                        <div className="flex gap-4">
                            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0 border border-destructive/20">
                                <AlertTriangle size={20} className="text-destructive" />
                            </div>
                            <div className="space-y-1.5 pt-1">
                                <h3 className="text-[14px] font-bold tracking-wider text-foreground uppercase font-mono">{t("确定要永久删除此密钥吗？")}</h3>
                                <p className="text-xs text-muted-foreground font-medium leading-relaxed">{t("此操作不可逆，密钥将被彻底抹除。")}</p>
                            </div>
                        </div>
                        <div className="flex justify-end gap-3 pt-2">
                            <Button
                                variant="outline"
                                onClick={() => setDeletingKeyId(null)}
                                className={`h-8 text-xs font-mono tracking-widest uppercase border-border text-muted-foreground tactile-btn bg-card/50 hover:bg-card`}
                            >
                                {t("取消")}
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={confirmDelete}
                                className="h-8 text-xs font-mono tracking-widest uppercase bg-destructive/10 border border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground tactile-btn transition-colors"
                            >
                                {t("DEL")}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
