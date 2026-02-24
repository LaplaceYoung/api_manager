import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { Label } from "../ui/label";
import { ShieldCheck, Lock, KeyRound } from "lucide-react";
import { useI18n } from "../../i18n";

export function InitVaultView({ onInitSuccess }: { onInitSuccess: () => void }) {
    const { t } = useI18n();
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password.length < 8) { setError(t("Passphrase must be at least 8 chars")); return; }
        if (password !== confirm) { setError(t("Passphrases do not match")); return; }
        setLoading(true); setError("");
        try {
            await invoke("init_vault", { password });
            onInitSuccess();
        } catch (err: any) {
            setError(err.toString());
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`flex min-h-screen animate-in fade-in duration-700 bg-background`}>
            {/* Left side: Hero Image */}
            <div className="hidden lg:flex w-5/12 relative border-r border-border overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-background/20 to-background z-10" />
                <div className="absolute inset-0 opacity-40 mix-blend-luminosity hover:mix-blend-normal transition-all duration-1000 bg-muted" />
                <div className="absolute bottom-12 left-12 z-20">
                    <h2 className="text-5xl font-display font-bold text-foreground tracking-widest uppercase mb-2">KeyForge</h2>
                    <p className="font-mono text-primary text-sm tracking-widest glitch-text" data-text={t("SECURE_VAULT // LOCAL_NODE")}>{t("SECURE_VAULT // LOCAL_NODE")}</p>
                </div>
            </div>

            {/* Right side: Form */}
            <div className="w-full lg:w-7/12 flex items-center justify-center p-6 sm:p-12 relative">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--primary)_0%,transparent_100%)] opacity-5 pointer-events-none" />

                <div className="w-full max-w-md space-y-8 relative z-10">
                    {/* Logo / Hero (Mobile only) */}
                    <div className="lg:hidden text-center space-y-3 animate-in fade-in slide-in-from-top-6 duration-500">
                        <div className="w-16 h-16 mx-auto glass-panel flex items-center justify-center core-breathing"
                            style={{ borderRadius: 'var(--card-radius)' }}>
                            <KeyRound size={28} className="text-primary" />
                        </div>
                        <h1 className="text-3xl font-display font-bold text-foreground uppercase tracking-widest">
                            KeyForge
                        </h1>
                        <p className="text-xs font-mono text-muted-foreground">{t("SECURE_VAULT // LOCAL_NODE")}</p>
                    </div>

                    <Card className="glass-panel text-foreground overflow-hidden relative animate-in fade-in slide-in-from-bottom-6 duration-500 delay-150 border-0 glow-border" style={{ borderRadius: 'var(--card-radius)' }}>
                        <form onSubmit={handleSubmit}>
                            <CardHeader className="relative z-10 border-b border-border pb-5">
                                <CardTitle className="text-xl font-display font-bold flex items-center gap-3 tracking-wide uppercase">
                                    <ShieldCheck size={22} className="text-primary" />
                                    {t("System Initialization")}
                                </CardTitle>
                                <CardDescription className="text-muted-foreground text-sm">
                                    {t("Set master passphrase. This key encrypts all local data and cannot be recovered if lost.")}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-5 pt-6 relative z-10">
                                <div className="space-y-2">
                                    <Label htmlFor="password" className="text-primary text-xs font-mono uppercase tracking-widest flex items-center gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                                        {t("Master Passphrase")}
                                    </Label>
                                    <Input id="password" type="password" value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className={`border-border text-foreground placeholder:text-muted-foreground/50 font-mono h-12 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all bg-card/50`}
                                        placeholder="••••••••" required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="confirm" className="text-muted-foreground text-xs font-mono uppercase tracking-widest">{t("Confirm Passphrase")}</Label>
                                    <Input id="confirm" type="password" value={confirm}
                                        onChange={(e) => setConfirm(e.target.value)}
                                        className={`border-border text-foreground placeholder:text-muted-foreground/50 font-mono h-12 focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all bg-card/50`}
                                        placeholder="••••••••" required />
                                </div>
                                {error && (
                                    <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-destructive/10 border border-destructive/20 animate-in fade-in slide-in-from-top-2 duration-200">
                                        <span className="text-sm text-destructive font-mono glitch-text" data-text={error}>{error}</span>
                                    </div>
                                )}
                            </CardContent>
                            <CardFooter className="relative z-10 pt-2 pb-6">
                                <Button type="submit" disabled={loading}
                                    className="w-full bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 hover:text-primary font-mono font-bold tracking-widest uppercase h-12 transition-all tactile-btn rounded-md">
                                    {loading ? (
                                        <span className="flex items-center gap-2">
                                            <div className="w-4 h-4 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                                            {t("GENERATING_KEYS...")}
                                        </span>
                                    ) : (
                                        <span className="flex items-center gap-2"><Lock size={16} /> {t("FORGE VAULT")}</span>
                                    )}
                                </Button>
                            </CardFooter>
                        </form>
                    </Card>
                </div>
            </div>
        </div>
    );
}
