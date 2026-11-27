"use client";

import { useEffect, useState } from "react";
import Link from "@/components/ui/fast-link";
import { m as motion } from "framer-motion";
import { ArrowRight, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ViewToggle, type ViewMode } from "@/components/ui/view-toggle";
import { Row, Table, Td, Th, THead } from "@/components/data/list-state";
import type { Tone } from "@/lib/status";
import { formatMAD } from "@/lib/money";
import { cn, formatDate, initials } from "@/lib/utils";

export interface JournalRow {
  id: string;
  createdAt: string; // ISO
  message: string;
  type: string;
  userName: string | null;
  amount: number | null;
  href: string | null;
}

const VIEW_KEY = "mactura.journal.view";
const TZ = "Africa/Casablanca";
const EASE = [0.16, 1, 0.3, 1] as const;

/** Libellé lisible et teinte d'un type d'évènement (la teinte porte un sens : vert = encaissé / accepté, rouge = annulé / refusé). */
const LABELS: [RegExp, string, Tone][] = [
  [/^payment\.created$/, "Paiement reçu", "success"],
  [/^payment\.voided$|^purchase\.payment_voided$/, "Paiement annulé", "danger"],
  [/^purchase\.paid$/, "Paiement fournisseur", "neutral"],
  [/^invoice\.issued$/, "Facture émise", "brand"],
  [/^invoice\.sent$/, "Facture envoyée", "brand"],
  [/^invoice\.(cancelled|voided)$/, "Facture annulée", "danger"],
  [/^invoice\./, "Facture", "brand"],
  [/^quote\.created$/, "Devis créé", "neutral"],
  [/^quote\.sent$/, "Devis envoyé", "neutral"],
  [/^quote\.accepted$/, "Devis accepté", "success"],
  [/^quote\.rejected$/, "Devis refusé", "danger"],
  [/^quote\.converted$/, "Devis converti", "brand"],
  [/^quote\./, "Devis", "neutral"],
  [/^customer\.created$/, "Client ajouté", "neutral"],
  [/^customer\./, "Client", "neutral"],
  [/^purchase\.created$/, "Achat enregistré", "neutral"],
  [/^purchase\.cancelled$/, "Achat annulé", "danger"],
  [/^purchase\./, "Achat", "neutral"],
  [/^supplier\./, "Fournisseur", "neutral"],
  [/^cash\./, "Trésorerie", "neutral"],
  [/^contract\./, "Contrat", "neutral"],
  [/^project\./, "Projet", "neutral"],
  [/^task\./, "Tâche", "neutral"],
  [/^employee\./, "Employé", "neutral"],
  [/^prospect\./, "Prospect", "neutral"],
  [/^product\./, "Produit", "neutral"],
  [/^company\./, "Entreprise", "neutral"],
];
function labelFor(type: string): { label: string; tone: Tone } {
  const hit = LABELS.find(([re]) => re.test(type));
  return hit ? { label: hit[1], tone: hit[2] } : { label: type, tone: "neutral" };
}

const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

function dayTitle(key: string): string {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: TZ });
  const yesterday = new Date(Date.now() - 86400000).toLocaleDateString("en-CA", { timeZone: TZ });
  if (key === today) return "Aujourd'hui";
  if (key === yesterday) return "Hier";
  return formatDate(new Date(`${key}T12:00:00Z`), "long");
}

/** Carte d'évènement : résumé lisible d'un coup d'œil ; toute la carte est cliquable quand l'évènement a une page associée. */
function EventCard({ r, index }: { r: JournalRow; index: number }) {
  const { label, tone } = labelFor(r.type);
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <Badge tone={tone}>{label}</Badge>
        <span className="text-xs tabular text-faint">{timeOf(r.createdAt)}</span>
      </div>
      <p className="mt-4 line-clamp-3 text-[15px] font-semibold leading-snug tracking-tight text-ink">{r.message}</p>
      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <div className="flex min-w-0 items-center gap-2">
          {r.userName ? (
            <>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-subtle text-[10px] font-semibold text-ink-soft">{initials(r.userName)}</span>
              <span className="truncate text-xs text-muted">{r.userName}</span>
            </>
          ) : <span className="text-xs text-faint">Système</span>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {r.amount ? <span className="whitespace-nowrap text-sm font-semibold tabular text-ink">{formatMAD(r.amount)}</span> : null}
          <ArrowRight className={cn("h-4 w-4 -translate-x-1 text-brand-700 opacity-0 transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100", !r.href && "invisible")} aria-hidden />
        </div>
      </div>
    </>
  );
  const cls = cn(
    "group flex h-full min-h-[176px] flex-col rounded-xl border border-line-soft bg-surface p-4 text-left shadow-[var(--shadow-sm)]",
    "transition duration-200 ease-out will-change-transform",
    "hover:-translate-y-1 hover:border-line hover:shadow-[var(--shadow-md)] focus-visible:-translate-y-1 focus-visible:shadow-[var(--shadow-md)]",
  );
  return (
    <motion.li
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 11) * 0.035, ease: EASE }}
    >
      {r.href ? <Link href={r.href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}
    </motion.li>
  );
}

/** Fil d'activité en cartes, regroupé par jour : apparition échelonnée, survol (élévation + flèche), clic = ouvrir l'élément concerné. */
function CardFeed({ rows }: { rows: JournalRow[] }) {
  const groups: { key: string; items: JournalRow[] }[] = [];
  for (const r of rows) {
    const k = dayKey(r.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.key === k) last.items.push(r);
    else groups.push({ key: k, items: [r] });
  }
  let n = 0;
  return (
    <div className="space-y-7">
      {groups.map((g) => (
        <section key={g.key} aria-label={dayTitle(g.key)}>
          <h2 className="mb-3 flex items-baseline gap-2 text-sm font-medium text-ink">
            {dayTitle(g.key)}
            <span className="text-xs font-normal tabular text-faint">{g.items.length}</span>
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {g.items.map((r) => <EventCard key={r.id} r={r} index={n++} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** État vide (composant client : l'icône est une fonction, elle ne peut pas être passée depuis la page serveur). */
export function JournalEmpty() {
  return <EmptyState icon={Clock} title="Aucune activité" description="Aucun événement ne correspond à ces critères." />;
}

/** Journal d'activité : cartes animées regroupées par jour, avec bascule vers le tableau d'origine. */
export function JournalFeed({ rows, total }: { rows: JournalRow[]; total: number }) {
  const [view, setView] = useState<ViewMode>("grid");
  useEffect(() => {
    try { const v = localStorage.getItem(VIEW_KEY); if (v === "grid" || v === "table") setView(v); } catch { /* stockage indisponible */ }
  }, []);
  const change = (m: ViewMode) => {
    setView(m);
    try { localStorage.setItem(VIEW_KEY, m); } catch { /* ignoré */ }
  };
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-[13px] text-muted"><span className="tabular font-medium text-ink-soft">{total}</span> évènement{total > 1 ? "s" : ""}</p>
        <ViewToggle mode={view} onChange={change} layoutId="journal-view-toggle" />
      </div>

      {view === "grid" ? (
        <CardFeed key={`${rows[0]?.id}-${rows.length}`} rows={rows} />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <THead>
              <Th>Date</Th>
              <Th>Événement</Th>
              <Th className="hidden md:table-cell">Utilisateur</Th>
              <Th align="right" className="hidden sm:table-cell">Montant</Th>
            </THead>
            <tbody>
              {rows.map((a, i) => (
                <Row key={a.id} index={i} href={a.href ?? undefined}>
                  <Td className="whitespace-nowrap text-[13px] text-ink-soft">
                    {formatDate(a.createdAt)}
                    <span className="ml-2 text-xs text-faint">{timeOf(a.createdAt)}</span>
                  </Td>
                  <Td>
                    <span className="text-[13px] text-ink">{a.href ? <Link href={a.href} className="hover:text-brand-700">{a.message}</Link> : a.message}</span>
                    <span className="block font-mono text-[11px] text-faint">{a.type}</span>
                  </Td>
                  <Td className="hidden md:table-cell">
                    {a.userName ? (
                      <span className="inline-flex items-center gap-2 text-[13px] text-ink-soft">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-subtle text-[10px] font-semibold text-ink-soft">{initials(a.userName)}</span>
                        {a.userName}
                      </span>
                    ) : <span className="text-faint">Système</span>}
                  </Td>
                  <Td align="right" className="hidden text-[13px] tabular text-ink-soft sm:table-cell">{a.amount ? formatMAD(a.amount) : "—"}</Td>
                </Row>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
    </div>
  );
}
