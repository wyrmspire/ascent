'use client';

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';

interface DataPoint {
    date: string;      // YYYY-MM-DD
    cushionDays: number;
}

interface TrendChartProps {
    history: DataPoint[];
    targetDays: number;
}

type ViewMode = '7d' | '30d';

function getTrend(data: DataPoint[]): 'up' | 'flat' | 'down' {
    if (data.length < 2) return 'flat';
    const first = data[0].cushionDays;
    const last = data[data.length - 1].cushionDays;
    const diff = last - first;
    if (diff > 0.5) return 'up';
    if (diff < -0.5) return 'down';
    return 'flat';
}

const trendColors = {
    up: { stroke: '#10b981', fill: '#d1fae5' },      // emerald
    flat: { stroke: '#f59e0b', fill: '#fef3c7' },     // amber
    down: { stroke: '#ef4444', fill: '#fee2e2' },     // red
};

function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function TrendChart({ history, targetDays }: TrendChartProps) {
    const [view, setView] = useState<ViewMode>('7d');

    const filtered = useMemo(() => {
        const days = view === '7d' ? 7 : 30;
        return history.slice(-days);
    }, [history, view]);

    const trend = getTrend(filtered);
    const colors = trendColors[trend];

    // Inssufficient data
    if (history.length < 2) {
        return (
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-sm font-medium uppercase tracking-wider text-slate-500">Your Trend</h2>
                </div>
                <p className="text-sm text-slate-400 text-center py-6">
                    Check back tomorrow to see your trend.
                </p>
            </div>
        );
    }

    const WIDTH = 280;
    const HEIGHT = 80;
    const PADDING = { top: 8, right: 8, bottom: 4, left: 8 };

    const chartWidth = WIDTH - PADDING.left - PADDING.right;
    const chartHeight = HEIGHT - PADDING.top - PADDING.bottom;

    const values = filtered.map(d => d.cushionDays);
    const minVal = Math.min(...values, 0);
    const maxVal = Math.max(...values, targetDays);
    const range = maxVal - minVal || 1;

    const toX = (i: number) => PADDING.left + (i / Math.max(filtered.length - 1, 1)) * chartWidth;
    const toY = (v: number) => PADDING.top + chartHeight - ((v - minVal) / range) * chartHeight;

    const points = filtered.map((d, i) => ({ x: toX(i), y: toY(d.cushionDays), d }));

    // SVG path for the line
    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

    // Fill path (close the area)
    const fillPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(PADDING.top + chartHeight).toFixed(1)} L ${points[0].x.toFixed(1)} ${(PADDING.top + chartHeight).toFixed(1)} Z`;

    // Target line Y position
    const targetY = toY(targetDays).toFixed(1);

    const lastPoint = points[points.length - 1];
    const latestValue = filtered[filtered.length - 1]?.cushionDays ?? 0;

    const trendLabel = trend === 'up' ? '↑ Trending up' : trend === 'down' ? '↓ Declining' : '→ Holding steady';
    const trendTextColor = trend === 'up' ? 'text-emerald-600' : trend === 'down' ? 'text-red-500' : 'text-amber-600';

    return (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h2 className="text-sm font-medium uppercase tracking-wider text-slate-500">Your Trend</h2>
                    <p className={`text-xs font-medium mt-0.5 ${trendTextColor}`}>{trendLabel}</p>
                </div>
                <div className="flex rounded-lg overflow-hidden border border-slate-200">
                    {(['7d', '30d'] as ViewMode[]).map(v => (
                        <button
                            key={v}
                            onClick={() => setView(v)}
                            className={`px-3 py-1 text-xs font-medium transition-colors ${view === v ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 hover:bg-slate-50'
                                }`}
                        >
                            {v === '7d' ? '7 days' : '30 days'}
                        </button>
                    ))}
                </div>
            </div>

            {/* SVG Chart */}
            <div className="w-full overflow-hidden">
                <svg
                    viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                    className="w-full"
                    style={{ height: 80 }}
                    aria-label={`Safety net trend over the last ${view === '7d' ? '7' : '30'} days`}
                >
                    {/* Fill area */}
                    <path d={fillPath} fill={colors.fill} opacity={0.4} />

                    {/* Target line */}
                    {targetDays <= maxVal && (
                        <>
                            <line
                                x1={PADDING.left}
                                y1={targetY}
                                x2={WIDTH - PADDING.right}
                                y2={targetY}
                                stroke="#6366f1"
                                strokeWidth={1}
                                strokeDasharray="4 2"
                                opacity={0.5}
                            />
                            <text x={WIDTH - PADDING.right - 4} y={Number(targetY) - 3} fontSize={7} fill="#6366f1" textAnchor="end" opacity={0.7}>
                                Goal
                            </text>
                        </>
                    )}

                    {/* Line */}
                    <path d={linePath} fill="none" stroke={colors.stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

                    {/* Data dots — show every N-th to avoid overcrowding */}
                    {points.map((p, i) => {
                        const isLast = i === points.length - 1;
                        if (!isLast && filtered.length > 10 && i % 3 !== 0) return null;
                        return (
                            <circle
                                key={i}
                                cx={p.x}
                                cy={p.y}
                                r={isLast ? 4 : 2}
                                fill={isLast ? colors.stroke : 'white'}
                                stroke={colors.stroke}
                                strokeWidth={isLast ? 0 : 1.5}
                            />
                        );
                    })}

                    {/* Latest value label */}
                    <text
                        x={lastPoint.x}
                        y={lastPoint.y - 7}
                        fontSize={9}
                        fontWeight="600"
                        fill={colors.stroke}
                        textAnchor="middle"
                    >
                        {latestValue.toFixed(1)}d
                    </text>
                </svg>
            </div>

            {/* Date labels */}
            <div className="flex justify-between mt-1">
                <span className="text-[10px] text-slate-400">{filtered[0] ? formatDate(filtered[0].date) : ''}</span>
                <span className="text-[10px] text-slate-400">Today</span>
            </div>
        </div>
    );
}
