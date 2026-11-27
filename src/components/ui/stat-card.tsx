"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const STAT_TONES = {
  brand: { tile: "bg-brand-50 text-brand-700 ring-brand-200/70", glow: "bg-brand-500/25" },
  sky: { tile: "bg-brand-50 text-brand-700 ring-brand-200/70", glow: "bg-brand-500/25" },
  emerald: { tile: "bg-emerald-50 text-emerald-700 ring-emerald-200/70", glow: "bg-emerald-500/25" },
  violet: { tile: "bg-brand-50 text-brand-700 ring-brand-200/70", glow: "bg-brand-500/25" },
  amber: { tile: "bg-amber-50 text-amber-700 ring-amber-200/80", glow: "bg-amber-500/25" },
  rose: { tile: "bg-rose-50 text-rose-700 ring-rose-200/70", glow: "bg-rose-500/25" },
} as const;

export type StatTone = keyof typeof STAT_TONES;

/**
 * Chiffre de synthèse : libellé, valeur, précision. Pas de carte propre : les chiffres sont regroupés dans une seule surface par la page
 * (voir `STAT_STRIP`). Les paramètres `icon`, `index` et `pulse` sont conservés pour compatibilité mais ne sont plus affichés.
 */
export const STAT_STRIP = "mb-5 grid grid-cols-2 overflow-hidden rounded-xl border border-line-soft bg-surface";

/** Cellule de la bande : filets fins entre colonnes (≥ lg) et entre lignes (en dessous), jamais de cartes imbriquées. */
export const STAT_CELL = "min-w-0 border-line-soft px-5 py-4 max-lg:[&:nth-child(n+3)]:border-t max-lg:even:border-l lg:not-first:border-l";

export function StatCard({ label, sub, tone, className, children }: {
  className?: string; label: string; sub?: string; icon?: LucideIcon; tone?: StatTone; index?: number; pulse?: boolean; children: React.ReactNode;
}) {
  return (
    <div className={cn(STAT_CELL, className)}>
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className={cn("mt-1.5 truncate text-2xl font-semibold leading-tight tracking-tight tabular", tone === "rose" ? "text-rose-700" : "text-ink")}>{children}</p>
      {sub && <p className="mt-1 truncate text-xs text-faint">{sub}</p>}
    </div>
  );
}
