'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatClock, getPhaseLabel } from '@/lib/sun';

interface ControlsPanelProps {
  timeOfDay: number;
  onTimeChange: (t: number) => void;
  fogginess: number;
  onFogChange: (f: number) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  playing: boolean;
  onTogglePlaying: () => void;
  showLabels: boolean;
  onToggleShowLabels: () => void;
}

const PRESETS: { label: string; time: number }[] = [
  { label: 'Dawn', time: 0.26 },
  { label: 'Noon', time: 0.5 },
  { label: 'Dusk', time: 0.78 },
  { label: 'Night', time: 0.02 },
];

/** Coarse label for the atmosphere slider. */
function fogLabel(f: number): string {
  if (f < 0.18) return 'Clear';
  if (f < 0.42) return 'Hazy';
  if (f < 0.7) return 'Misty';
  return 'Foggy';
}

const EDGE = 8; // keep this many px of the panel on-screen while dragging

function clampNum(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

export function ControlsPanel({
  timeOfDay,
  onTimeChange,
  fogginess,
  onFogChange,
  autoRotate,
  onToggleAutoRotate,
  playing,
  onTogglePlaying,
  showLabels,
  onToggleShowLabels,
}: ControlsPanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  // `null` ⇒ use the CSS default (lower-right corner). Once dragged, switch to
  // explicit viewport coordinates.
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  // A ref drives the actual drag (so a move right after press doesn't wait on a
  // re-render); the state only toggles the grabbing cursor / lifted shadow.
  const draggingRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const grabOffset = useRef({ x: 0, y: 0 });

  // Keep a dragged panel on-screen if the window is resized.
  useEffect(() => {
    if (!pos) return;
    const onResize = () => {
      const el = panelRef.current;
      if (!el) return;
      const { width, height } = el.getBoundingClientRect();
      setPos((p) =>
        p
          ? {
              x: clampNum(p.x, EDGE, Math.max(EDGE, window.innerWidth - width - EDGE)),
              y: clampNum(p.y, EDGE, Math.max(EDGE, window.innerHeight - height - EDGE)),
            }
          : p,
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [pos]);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    // Let the controls themselves (sliders, buttons) handle their own pointer
    // events — only bare areas of the panel start a drag.
    if ((e.target as HTMLElement).closest('input, button')) return;
    const el = panelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    grabOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    setPos({ x: rect.left, y: rect.top });
    draggingRef.current = true;
    setDragging(true);
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture is best-effort; dragging still works without it.
    }
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const el = panelRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    setPos({
      x: clampNum(e.clientX - grabOffset.current.x, EDGE, window.innerWidth - width - EDGE),
      y: clampNum(e.clientY - grabOffset.current.y, EDGE, window.innerHeight - height - EDGE),
    });
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    draggingRef.current = false;
    setDragging(false);
    try {
      panelRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore — see setPointerCapture above.
    }
  }, []);

  const style: React.CSSProperties | undefined = pos
    ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' }
    : undefined;

  return (
    <section
      ref={panelRef}
      className={`panel${dragging ? ' panel--dragging' : ''}`}
      style={style}
      aria-label="Scene controls"
      title="Drag to move"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <div className="panel__row panel__row--time">
        <span className="panel__phase">{getPhaseLabel(timeOfDay)}</span>
        <span className="panel__clock">{formatClock(timeOfDay)}</span>
      </div>

      <input
        className="panel__slider"
        type="range"
        min={0}
        max={1}
        step={0.005}
        value={timeOfDay}
        onChange={(e) => onTimeChange(parseFloat(e.target.value))}
        aria-label="Time of day"
        aria-valuetext={`${getPhaseLabel(timeOfDay)}, ${formatClock(timeOfDay)}`}
      />

      <div className="panel__presets">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            className="panel__chip"
            onClick={() => onTimeChange(p.time)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="panel__row panel__row--time">
        <span className="panel__sublabel">Atmosphere</span>
        <span className="panel__clock">{fogLabel(fogginess)}</span>
      </div>

      <input
        className="panel__slider panel__slider--fog"
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={fogginess}
        onChange={(e) => onFogChange(parseFloat(e.target.value))}
        aria-label="Fog and clouds"
        aria-valuetext={fogLabel(fogginess)}
      />

      <div className="panel__toggles">
        <button
          type="button"
          className={`panel__toggle${playing ? ' panel__toggle--on' : ''}`}
          onClick={onTogglePlaying}
          aria-pressed={playing}
        >
          {playing ? '❚❚ Pause sky' : '► Play day'}
        </button>
        <button
          type="button"
          className={`panel__toggle${autoRotate ? ' panel__toggle--on' : ''}`}
          onClick={onToggleAutoRotate}
          aria-pressed={autoRotate}
        >
          {autoRotate ? '◉ Auto-orbit on' : '○ Auto-orbit off'}
        </button>
        <button
          type="button"
          className={`panel__toggle${showLabels ? ' panel__toggle--on' : ''}`}
          onClick={onToggleShowLabels}
          aria-pressed={showLabels}
        >
          {showLabels ? '◉ Labels on' : '○ Labels off'}
        </button>
      </div>
    </section>
  );
}
