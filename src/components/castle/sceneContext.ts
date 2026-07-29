import { createContext, useContext } from 'react';
import type { CastleMaterials } from './useCastleMaterials';

export interface SceneContextValue {
  materials: CastleMaterials;
  selectedHotspotId: string | null;
  onSelectHotspot: (id: string | null) => void;
  /** Whether the clickable hotspot pins (dots + labels) are shown. */
  showLabels: boolean;
}

export const SceneContext = createContext<SceneContextValue | null>(null);

/** Access shared scene state from any component rendered inside the Canvas. */
export function useScene(): SceneContextValue {
  const ctx = useContext(SceneContext);
  if (!ctx) {
    throw new Error('useScene must be used within a SceneContext provider');
  }
  return ctx;
}
