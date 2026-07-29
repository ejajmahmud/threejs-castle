'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { HOTSPOTS } from '@/lib/hotspots';
import { ControlsPanel } from './ui/ControlsPanel';
import { InfoCard } from './ui/InfoCard';
import { LoadingScreen } from './ui/LoadingScreen';

// The Canvas touches the DOM/WebGL, so load it on the client only.
const CastleScene = dynamic(() => import('./CastleScene'), {
  ssr: false,
  loading: () => <LoadingScreen />,
});

/** Seconds for one full in-scene day when the sky animation is playing. */
const DAY_SPEED = 0.02;

export function CastleExperience() {
  const [timeOfDay, setTimeOfDay] = useState(0.36); // mid-morning
  const [fogginess, setFogginess] = useState(0.32); // clear (0) → heavy fog/clouds (1)
  const [autoRotate, setAutoRotate] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(null);

  // Animated day/night cycle, throttled so the colour crossfade re-renders the
  // scene a few times a second rather than every frame.
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const accRef = useRef(0);
  useEffect(() => {
    if (!playing) return;
    let active = true;
    const tick = (ts: number) => {
      if (!active) return;
      if (lastRef.current) {
        const dt = (ts - lastRef.current) / 1000;
        accRef.current += dt;
        if (accRef.current > 0.07) {
          const advance = accRef.current * DAY_SPEED;
          accRef.current = 0;
          setTimeOfDay((t) => (t + advance) % 1);
        }
      }
      lastRef.current = ts;
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(rafRef.current);
      lastRef.current = 0;
      accRef.current = 0;
    };
  }, [playing]);

  const handleSelect = useCallback((id: string | null) => {
    setSelectedHotspotId(id);
    if (id) setAutoRotate(false);
  }, []);

  // Hiding the pins also dismisses any open info card, so the view declutters
  // cleanly rather than leaving a card with no marker behind it.
  const handleToggleLabels = useCallback(() => {
    setShowLabels((v) => {
      if (v) setSelectedHotspotId(null);
      return !v;
    });
  }, []);

  const selected = HOTSPOTS.find((h) => h.id === selectedHotspotId) ?? null;

  return (
    <main className="experience">
      <CastleScene
        timeOfDay={timeOfDay}
        fogginess={fogginess}
        autoRotate={autoRotate}
        showLabels={showLabels}
        selectedHotspotId={selectedHotspotId}
        onSelectHotspot={handleSelect}
      />

      <header className="titlebar">
        <h1 className="titlebar__title">Neuschwanstein</h1>
        <p className="titlebar__subtitle">An interactive Three.js castle</p>
      </header>

      <ControlsPanel
        timeOfDay={timeOfDay}
        onTimeChange={setTimeOfDay}
        fogginess={fogginess}
        onFogChange={setFogginess}
        autoRotate={autoRotate}
        onToggleAutoRotate={() => setAutoRotate((v) => !v)}
        playing={playing}
        onTogglePlaying={() => setPlaying((v) => !v)}
        showLabels={showLabels}
        onToggleShowLabels={handleToggleLabels}
      />

      <InfoCard hotspot={selected} onClose={() => setSelectedHotspotId(null)} />

      <p className="hint">Drag to orbit · Scroll to zoom · Click a marker to explore</p>
    </main>
  );
}
