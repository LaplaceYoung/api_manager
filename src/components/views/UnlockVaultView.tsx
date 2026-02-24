import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card";
import { Label } from "../ui/label";
import { Unlock, KeyRound, Fingerprint } from "lucide-react";
import { useI18n } from "../../i18n";

export function UnlockVaultView({ onUnlockSuccess }: { onUnlockSuccess: () => void }) {
    const { t } = useI18n();
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [shake, setShake] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true); setError("");
        try {
            const isSuccess = await invoke<boolean>("unlock_vault", { password });
            if (isSuccess) {
                onUnlockSuccess();
            } else {
                setError("密码错误或无效");
                setShake(true);
                setTimeout(() => setShake(false), 500);
            }
        } catch (err: any) {
            setError(err.toString());
            setShake(true);
            setTimeout(() => setShake(false), 500);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`flex min-h-screen animate-in fade-in duration-700 bg-background`}>
            {/* Left side: Hero Image */}
            <div className={`hidden lg:flex w-5/12 relative border-r border-border overflow-hidden transition-all duration-300 ${shake ? "scale-[1.02] filter blur-[2px] brightness-150" : ""}`}>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-background/20 to-background z-10" />
                <div className="absolute inset-0 opacity-40 mix-blend-luminosity hover:mix-blend-normal transition-all duration-1000 bg-muted" />
                <div className="absolute bottom-12 left-12 z-20">
                    <h2 className="text-5xl font-display font-bold text-foreground tracking-widest uppercase mb-2">KeyForge</h2>
                    <p className={`font-mono text-primary text-sm tracking-widest ${shake ? 'glitch-text text-destructive' : ''}`} data-text={t("SYSTEM_LOCKED // AWAITING_DECRYPTION")}>{t("SYSTEM_LOCKED // AWAITING_DECRYPTION")}</p>
                </div>
            </div>

            {/* Right side: Form */}
            <div className="w-full lg:w-7/12 flex items-center justify-center p-6 sm:p-12 relative">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--primary)_0%,transparent_100%)] opacity-5 pointer-events-none" />

                <div className="w-full max-w-md space-y-8 relative z-10">
                    {/* Logo / Hero (Mobile only) */}
                    <div className="lg:hidden text-center space-y-3 animate-in fade-in slide-in-from-top-6 duration-500">
                        <div className="w-16 h-16 mx-auto glass-panel flex items-center justify-center overflow-hidden"
                            style={{ borderRadius: 'var(--card-radius)' }}>
                            <Fingerprint size={28} className="text-primary relative z-10" />
                        </div>
                        <h1 className="text-3xl font-display font-bold text-foreground uppercase tracking-widest">
                            KeyForge
                        </h1>
                        <p className="text-xs font-mono text-muted-foreground">{t("SYSTEM_LOCKED // AWAITING_DECRYPTION")}</p>
                    </div>

                    <Card className={`glass-panel text-foreground overflow-hidden relative animate-in fade-in slide-in-from-bottom-6 duration-500 delay-150 border-0 glow-border ${shake ? "animate-shake border border-destructive shadow-[0_0_40px_rgba(255,0,0,0.4)]" : ""}`} style={{ borderRadius: 'var(--card-radius)' }}>
                        <form onSubmit={handleSubmit}>
                            <CardHeader className="relative z-10 border-b border-border pb-5">
                                <CardTitle className="text-xl font-display font-bold flex items-center gap-3 tracking-wide uppercase">
                                    <KeyRound size={22} className="text-primary" />
                                    {t("Vault Authentication")}
                                </CardTitle>
                                <CardDescription className="text-muted-foreground text-sm">
                                    {t("Enter master passphrase to unlock your secure local node.")}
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
                                        placeholder="••••••••" required autoFocus />
                                </div>
                                {error && (
                                    <div className="flex items-center gap-2 px-4 py-3 rounded-md bg-destructive/10 border border-destructive/20 animate-in fade-in slide-in-from-top-2 duration-200">
                                        <span className={`text-sm text-destructive font-mono ${shake ? 'glitch-text' : ''}`} data-text={error}>{error}</span>
                                    </div>
                                )}
                            </CardContent>
                            <CardFooter className="relative z-10 pt-2 pb-6">
                                <Button type="submit" disabled={loading}
                                    className="w-full bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 hover:text-primary font-mono font-bold tracking-widest uppercase h-12 transition-all tactile-btn rounded-md">
                                    {loading ? (
                                        <span className="flex items-center gap-2">
                                            <div className="w-4 h-4 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                                            {t("DECRYPTING...")}
                                        </span>
                                    ) : (
                                        <span className="flex items-center gap-2"><Unlock size={16} /> {t("UNLOCK VAULT")}</span>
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
