import { useRef, useCallback } from "react";

interface CustomSliderProps {
    min: number;
    max: number;
    value: number;
    onChange: (value: number) => void;
    label: string;
    unit?: string;
    color?: string;
}

export function CustomSlider({ min, max, value, onChange, label, unit = "" }: CustomSliderProps) {
    const percent = ((value - min) / (max - min)) * 100;
    const containerRef = useRef<HTMLDivElement>(null);
    const isDragging = useRef(false);

    // 直接从鼠标位置计算值，绕过 input[type=range] 的延迟
    const calcValueFromEvent = useCallback((clientX: number) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const newValue = Math.round(min + ratio * (max - min));
        onChange(newValue);
    }, [min, max, onChange]);

    const handlePointerDown = useCallback((e: React.PointerEvent) => {
        isDragging.current = true;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        calcValueFromEvent(e.clientX);
    }, [calcValueFromEvent]);

    const handlePointerMove = useCallback((e: React.PointerEvent) => {
        if (!isDragging.current) return;
        calcValueFromEvent(e.clientX);
    }, [calcValueFromEvent]);

    const handlePointerUp = useCallback(() => {
        isDragging.current = false;
    }, []);

    return (
        <div className="space-y-2.5">
            <label className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest flex justify-between items-center">
                <span>{label}</span>
                <span className="text-primary tabular-nums font-bold text-xs">{value}{unit}</span>
            </label>
            <div
                ref={containerRef}
                className="relative h-7 flex items-center cursor-pointer touch-none select-none"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
            >
                {/* 轨道背景 */}
                <div className="absolute inset-x-0 h-1.5 rounded-full bg-secondary overflow-hidden">
                    <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${percent}%` }}
                    />
                </div>
                {/* 滑块 */}
                <div
                    className="absolute w-4 h-4 rounded-full bg-foreground shadow-lg border-2 border-background pointer-events-none"
                    style={{ left: `calc(${percent}% - 8px)` }}
                />
            </div>
        </div>
    );
}
