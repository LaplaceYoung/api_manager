import { Check } from "lucide-react";

interface CustomCheckboxProps {
    checked: boolean;
    onChange: () => void;
    label?: string;
}

export function CustomCheckbox({ checked, onChange, label }: CustomCheckboxProps) {
    return (
        <button
            type="button"
            onClick={onChange}
            className="flex items-center gap-2 group cursor-pointer"
        >
            <div
                className={`w-4 h-4 rounded flex items-center justify-center border transition-all duration-200
          ${checked
                        ? "bg-primary border-primary shadow-[0_0_8px_var(--glow-color)]"
                        : "border-border bg-card group-hover:border-primary/50"
                    }`}
            >
                {checked && <Check size={12} className="text-primary-foreground animate-in zoom-in-50 duration-150" />}
            </div>
            {label && <span className="text-sm text-foreground/80 select-none">{label}</span>}
        </button>
    );
}
