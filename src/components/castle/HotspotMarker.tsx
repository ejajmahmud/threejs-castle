'use client';

import { Html } from '@react-three/drei';
import type { Hotspot } from '@/lib/hotspots';
import { HOTSPOTS } from '@/lib/hotspots';
import { useScene } from './sceneContext';

function Marker({ hotspot }: { hotspot: Hotspot }) {
  const { selectedHotspotId, onSelectHotspot } = useScene();
  const active = selectedHotspotId === hotspot.id;

  return (
    <group position={hotspot.position}>
      <Html center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
        <button
          type="button"
          className={`hotspot${active ? ' hotspot--active' : ''}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onSelectHotspot(active ? null : hotspot.id);
          }}
          aria-label={hotspot.title}
          aria-pressed={active}
          aria-haspopup="dialog"
        >
          <span className="hotspot__dot" />
          <span className="hotspot__label">{hotspot.title}</span>
        </button>
      </Html>
    </group>
  );
}

/** Renders every hotspot pin — unless the user has hidden the labels. */
export function HotspotMarkers() {
  const { showLabels } = useScene();
  if (!showLabels) return null;
  return (
    <>
      {HOTSPOTS.map((h) => (
        <Marker key={h.id} hotspot={h} />
      ))}
    </>
  );
}
