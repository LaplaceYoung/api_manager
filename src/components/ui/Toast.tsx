import { useState, useCallback, createContext, useContext } from "react";

interface ToastItem {
    id: number;
    message: string;
    type: "success" | "error" | "info";
}

interface ToastContextType {
    toast: (message: string, type?: "success" | "error" | "info") => void;
}

const ToastContext = createContext<ToastContextType>({ toast: () => { } });

export function useToast() {
    return useContext(ToastContext);
}

let toastIdCounter = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    const toast = useCallback((message: string, type: "success" | "error" | "info" = "info") => {
        const id = ++toastIdCounter;
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 3500);
    }, []);

    const typeStyles: Record<string, string> = {
        success: "border-emerald-500/50 bg-emerald-950/80 text-emerald-300",
        error: "border-red-500/50 bg-red-950/80 text-red-300",
        info: "border-cyan-500/50 bg-cyan-950/80 text-cyan-300",
    };

    return (
        <ToastContext.Provider value={{ toast }}>
            {children}
            <div className="fixed bottom-6 right-6 z-[999] flex flex-col gap-3 pointer-events-none">
                {toasts.map((t) => (
                    <div
                        key={t.id}
                        className={`pointer-events-auto px-5 py-3 border text-sm font-medium shadow-2xl
              animate-in fade-in slide-in-from-bottom-4 duration-300 ${typeStyles[t.type]}`}
                        style={{ borderRadius: 'var(--card-radius)', backdropFilter: 'var(--backdrop-blur, blur(16px))' }}
                    >
                        {t.message}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}
