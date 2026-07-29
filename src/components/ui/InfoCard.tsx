'use client';

import { useEffect, useRef } from 'react';
import type { Hotspot } from '@/lib/hotspots';

interface InfoCardProps {
  hotspot: Hotspot | null;
  onClose: () => void;
}

export function InfoCard({ hotspot, onClose }: InfoCardProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  // When a hotspot opens the card, move focus into it and close on Escape;
  // restore focus to whatever opened it when it closes.
  useEffect(() => {
    if (!hotspot) return;
    restoreFocusRef.current = (document.activeElement as HTMLElement) ?? null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      restoreFocusRef.current?.focus?.();
    };
  }, [hotspot, onClose]);

  if (!hotspot) return null;
  const titleId = `${hotspot.id}-title`;
  const detailId = `${hotspot.id}-detail`;

  return (
    <aside className="infocard" role="dialog" aria-labelledby={titleId} aria-describedby={detailId}>
      <button
        ref={closeRef}
        type="button"
        className="infocard__close"
        onClick={onClose}
        aria-label="Close"
      >
        ×
      </button>
      <p className="infocard__eyebrow">{hotspot.summary}</p>
      <h2 id={titleId} className="infocard__title">
        {hotspot.title}
      </h2>
      <p id={detailId} className="infocard__detail">
        {hotspot.detail}
      </p>
    </aside>
  );
}
