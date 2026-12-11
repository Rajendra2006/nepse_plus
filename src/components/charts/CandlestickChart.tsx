import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  HistogramSeries,
  LineSeries,
  createChart,
} from 'lightweight-charts';
import { DailyPriceCandle } from '../../types/market';
import {
  calculateBollingerBands,
  calculateEMA,
  calculateSMA,
} from '../../lib/indicators';
import { useTheme } from '../../context/ThemeContext';

interface CandlestickChartProps {
  candles: DailyPriceCandle[];
  showSma20?: boolean;
  showEma50?: boolean;
  showBollinger?: boolean;
  height?: number;
}

interface CrosshairReadout {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function CandlestickChart({
  candles,
  showSma20 = false,
  showEma50 = false,
  showBollinger = false,
  height = 400,
}: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const [hovered, setHovered] = useState<CrosshairReadout | null>(null);

  const closes = useMemo(() => candles.map((c) => c.close), [candles]);
  const sma20 = useMemo(() => calculateSMA(closes, 20), [closes]);
  const ema50 = useMemo(() => calculateEMA(closes, 50), [closes]);
  const bb = useMemo(() => calculateBollingerBands(closes, 20, 2), [closes]);

  const latestCandle = candles[candles.length - 1];

  useEffect(() => {
    const el = containerRef.current;
    if (!el || candles.length === 0) return;

    const isDark = theme === 'dark';
    const chart = createChart(el, {
      width: el.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: isDark ? '#111827' : '#FFFFFF' },
        textColor: isDark ? '#94A3B8' : '#475569',
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isDark ? '#1E293B' : '#F1F5F9' },
        horzLines: { color: isDark ? '#1E293B' : '#F1F5F9' },
      },
      crosshair: {
        mode: 0,
      },
      rightPriceScale: {
        borderColor: isDark ? '#1E293B' : '#E2E8F0',
      },
      timeScale: {
        borderColor: isDark ? '#1E293B' : '#E2E8F0',
      },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: isDark ? '#22C55E' : '#16A34A',
      downColor: isDark ? '#EF4444' : '#DC2626',
      borderVisible: false,
      wickUpColor: isDark ? '#22C55E' : '#16A34A',
      wickDownColor: isDark ? '#EF4444' : '#DC2626',
    });

    candleSeries.setData(
      candles.map((c) => ({
        time: c.tradeDate,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.78, bottom: 0 },
    });
    volumeSeries.setData(
      candles.map((c) => ({
        time: c.tradeDate,
        value: c.volume,
        color:
          c.close >= c.open
            ? isDark
              ? 'rgba(34, 197, 94, 0.25)'
              : 'rgba(22, 163, 74, 0.25)'
            : isDark
            ? 'rgba(239, 68, 68, 0.25)'
            : 'rgba(220, 38, 38, 0.25)',
      }))
    );

    if (showSma20) {
      const s20 = chart.addSeries(LineSeries, {
        color: '#2563EB',
        lineWidth: 2,
        title: 'SMA 20',
      });
      s20.setData(
        candles
          .map((c, idx) =>
            sma20[idx] !== null ? { time: c.tradeDate, value: sma20[idx]! } : null
          )
          .filter((d): d is { time: string; value: number } => d !== null)
      );
    }

    if (showEma50) {
      const e50 = chart.addSeries(LineSeries, {
        color: '#D97706',
        lineWidth: 2,
        title: 'EMA 50',
      });
      e50.setData(
        candles
          .map((c, idx) =>
            ema50[idx] !== null ? { time: c.tradeDate, value: ema50[idx]! } : null
          )
          .filter((d): d is { time: string; value: number } => d !== null)
      );
    }

    if (showBollinger) {
      const bbUpper = chart.addSeries(LineSeries, {
        color: '#64748B',
        lineWidth: 1,
        lineStyle: 2,
        title: 'BB Upper',
      });
      const bbLower = chart.addSeries(LineSeries, {
        color: '#64748B',
        lineWidth: 1,
        lineStyle: 2,
        title: 'BB Lower',
      });
      bbUpper.setData(
        candles
          .map((c, idx) =>
            bb.upper[idx] !== null ? { time: c.tradeDate, value: bb.upper[idx]! } : null
          )
          .filter((d): d is { time: string; value: number } => d !== null)
      );
      bbLower.setData(
        candles
          .map((c, idx) =>
            bb.lower[idx] !== null ? { time: c.tradeDate, value: bb.lower[idx]! } : null
          )
          .filter((d): d is { time: string; value: number } => d !== null)
      );
    }

    const candleByDate = new Map(candles.map((c) => [c.tradeDate, c]));

    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        setHovered(null);
        return;
      }
      const key = String(param.time);
      const match = candleByDate.get(key);
      if (match) {
        setHovered({
          date: match.tradeDate,
          open: match.open,
          high: match.high,
          low: match.low,
          close: match.close,
          volume: match.volume,
        });
      }
    });

    chart.timeScale().fitContent();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        chart.applyOptions({ width: entry.contentRect.width });
      }
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, [candles, theme, height, showSma20, showEma50, showBollinger, sma20, ema50, bb]);

  const readout = hovered || (latestCandle
    ? {
        date: latestCandle.tradeDate,
        open: latestCandle.open,
        high: latestCandle.high,
        low: latestCandle.low,
        close: latestCandle.close,
        volume: latestCandle.volume,
      }
    : null);

  return (
    <div className="relative w-full">
      {readout && (
        <div className="mb-2 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-mono font-medium text-[#0F172A] dark:text-[#F8FAFC]">
            {readout.date}
          </span>
          <span className="tabular-nums">O: {readout.open.toFixed(2)}</span>
          <span className="tabular-nums">H: {readout.high.toFixed(2)}</span>
          <span className="tabular-nums">L: {readout.low.toFixed(2)}</span>
          <span className="tabular-nums font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            C: {readout.close.toFixed(2)}
          </span>
          <span className="tabular-nums">Vol: {readout.volume.toLocaleString()}</span>
        </div>
      )}
      <div
        ref={containerRef}
        data-testid="candlestick-chart"
        className="w-full overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-[#1E293B]"
        style={{ height }}
      />
    </div>
  );
}
