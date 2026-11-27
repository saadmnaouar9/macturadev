"use client";

import dynamic from "next/dynamic";
import { m as motion } from "framer-motion";
import { MapPin } from "lucide-react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Skeleton } from "@/components/ui/skeleton";
import { STAT_CELL, STAT_STRIP } from "@/components/ui/stat-card";
import type { CardApi } from "@/components/data/resource-view";
import { cityCoords } from "@/lib/geo";
import { formatMAD } from "@/lib/money";
import { cn, initials } from "@/lib/utils";
import type { MapPoint } from "./suppliers-map";

const EASE = [0.16, 1, 0.3, 1] as const;

// Leaflet n'est chargé qu'après l'affichage de la page, et uniquement côté navigateur
const SuppliersMap = dynamic(() => import("./suppliers-map"), { ssr: false, loading: () => <Skeleton className="h-[400px] w-full rounded-none lg:h-[480px]" /> });

export interface SupplierStats {
  count: number;
  payable: number;
  dueCount: number;
}

/** Chiffre de synthèse : filets fins entre colonnes (même style que les autres pages) */
function Kpi({ label, sub, alert, children }: { label: string; sub: string; alert?: boolean; children: React.ReactNode }) {
  return (
    <div className={STAT_CELL}>
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className={cn("mt-1.5 truncate text-xl font-semibold leading-tight tracking-tight tabular sm:text-2xl", alert ? "text-rose-700" : "text-ink")}>{children}</p>
      <p className="mt-1 truncate text-xs text-faint">{sub}</p>
    </div>
  );
}

/** Synthèse des fournisseurs + carte interactive 2D (villes, soldes à payer) */
export function SuppliersPanel({ stats, points }: { stats: SupplierStats; points: MapPoint[] }) {
  const cities = new Set(points.map((p) => (cityCoords(p.city) ? p.city : null)).filter(Boolean)).size;
  return (
    <>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className={`${STAT_STRIP} lg:grid-cols-4`}>
        <Kpi label="Fournisseurs" sub="dans votre carnet"><AnimatedNumber value={stats.count} kind="int" /></Kpi>
        <Kpi label="Total à payer" sub="factures d'achat non soldées"><AnimatedNumber value={stats.payable} kind="mad" /></Kpi>
        <Kpi label="À régler" alert={stats.dueCount > 0} sub={stats.dueCount > 0 ? "fournisseurs avec un solde" : "aucun solde en attente"}><AnimatedNumber value={stats.dueCount} kind="int" /></Kpi>
        <Kpi label="Villes couvertes" sub="sur la carte ci-dessous"><AnimatedNumber value={cities} kind="int" /></Kpi>
      </motion.div>
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.12, ease: EASE }} className="mb-5 overflow-hidden rounded-xl border border-line-soft bg-surface shadow-[var(--shadow-sm)] transition-shadow duration-300 hover:shadow-[var(--shadow-md)]">
        <div className="flex items-center gap-3.5 border-b border-line-soft px-5 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-subtle text-ink-soft ring-1 ring-inset ring-line-soft"><MapPin className="h-[18px] w-[18px]" /></span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">Carte des fournisseurs</h2>
            <p className="text-[13px] text-muted">Répartition par ville · cliquez sur un repère pour voir les fournisseurs</p>
          </div>
        </div>
        <SuppliersMap points={points} />
      </motion.section>
    </>
  );
}

type Row = { id: string } & Record<string, unknown>;

/** Carte d'un fournisseur (affichage « Cartes » de la liste) */
export function SupplierCard({ row, api }: { row: Row; api: CardApi }) {
  const name = String(row.name ?? "");
  const contact = row.contact ? String(row.contact) : null;
  const city = row.city ? String(row.city) : null;
  const ice = row.ice ? String(row.ice) : null;
  const balance = Number(row.balance ?? 0);
  const purchases = Number(row.purchaseCount ?? 0);
  const days = row.paymentDays ? Number(row.paymentDays) : null;
  const primary = api.extras[0];
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay: Math.min(api.index, 14) * 0.035, ease: EASE }}
      onClick={(e) => {
        if (!api.editable || (e.target as HTMLElement).closest("button,a,[role=menuitem],[data-no-row-click]")) return;
        api.open();
      }}
      className={cn("group relative flex flex-col overflow-hidden rounded-xl border border-line-soft bg-surface p-4 shadow-[var(--shadow-xs)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]", api.editable && "cursor-pointer")}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-sm font-semibold text-brand-700 ">{initials(name || "?")}</span>
        <div className="min-w-0 flex-1">
          <button className="block max-w-full truncate text-left text-[15px] font-semibold text-ink outline-none transition-colors group-hover:text-brand-700 focus-visible:underline" onClick={api.open} disabled={!api.editable}>{name}</button>
          {contact && <p className="truncate text-xs text-muted">{contact}</p>}
        </div>
        {api.menu}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11.5px]">
        {city && <span className="inline-flex items-center gap-1 rounded-full bg-brand-500/10 px-2 py-0.5 font-medium text-brand-700"><MapPin className="h-3 w-3" />{city}</span>}
        {days !== null && <span className="rounded-full bg-subtle px-2 py-0.5 font-medium text-muted">Paiement à {days} j</span>}
        {ice && <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-muted">ICE {ice}</span>}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div>
          <p className="text-[11px] text-muted">Achats</p>
          <p className="mt-0.5 text-[15px] font-semibold tabular text-ink">{purchases}</p>
        </div>
        <div className={cn("rounded-lg p-2.5 ring-1 ring-inset", balance > 0 ? "bg-accent-500/8 ring-accent-500/25" : "bg-emerald-500/8 ring-emerald-500/20")}>
          <p className="text-[11px] text-muted">Reste à payer</p>
          <p className={cn("mt-0.5 truncate text-[15px] font-semibold tabular", balance > 0 ? "text-accent-600" : "text-emerald-700")}>{balance > 0 ? formatMAD(balance) : "À jour"}</p>
        </div>
      </div>
      {primary?.href && (
        <a href={primary.href} className="mt-3 inline-flex items-center gap-1.5 self-start text-[12.5px] font-medium text-brand-700 hover:underline" data-no-row-click>
          {primary.icon} {primary.label}
        </a>
      )}
    </motion.div>
  );
}
