import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";

interface Option {
    value: string;
    label: string;
    icon?: React.ReactNode;
}

interface CustomSelectProps {
    options: Option[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

export function CustomSelect({ options, value, onChange, placeholder = "请选择..." }: CustomSelectProps) {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const selected = options.find(o => o.value === value);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setIsOpen(false);
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    return (
        <div ref={ref} className="relative w-full">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center justify-between w-full h-10 px-3 py-2
          border border-border bg-card backdrop-blur-md text-sm text-foreground
          hover:border-primary/30 transition-all duration-200 focus:outline-none focus:ring-1 focus:ring-primary/50"
                style={{ borderRadius: 'var(--card-radius)' }}
            >
                <span className="flex items-center gap-2">
                    {selected?.icon}
                    {selected ? selected.label : <span className="text-zinc-500">{placeholder}</span>}
                </span>
                <ChevronDown size={16} className={`text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
            </button>

            {isOpen && (
                <div className="absolute z-50 mt-1 w-full border border-border bg-popover/95
          shadow-2xl shadow-black/50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200"
                    style={{ borderRadius: 'var(--card-radius)', backdropFilter: 'var(--backdrop-blur, blur(16px))' }}>
                    <div className="max-h-60 overflow-y-auto py-1 custom-scrollbar">
                        {options.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => { onChange(opt.value); setIsOpen(false); }}
                                className={`flex items-center gap-2 w-full px-3 py-2.5 text-sm transition-all duration-150 text-left
                  ${opt.value === value
                                        ? "bg-primary/15 text-primary border-l-2 border-primary"
                                        : "text-popover-foreground hover:bg-secondary hover:text-foreground border-l-2 border-transparent"
                                    }`}
                            >
                                {opt.icon}
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
