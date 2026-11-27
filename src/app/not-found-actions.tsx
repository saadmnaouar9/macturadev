"use client";

import Link from "@/components/ui/fast-link";
import { usePathname } from "next/navigation";

const LISTS: Record<string, string> = { factures: "les factures", devis: "les devis", clients: "les clients" };

/** Actions de la page 404 : retour au tableau de bord, et à la liste concernée quand l'adresse en est une fiche (/factures/…, /devis/…, /clients/…). */
export function NotFoundActions() {
  const segment = usePathname().split("/")[1] ?? "";
  const label = LISTS[segment];
  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
      <Link href="/dashboard" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-400">Retour au tableau de bord</Link>
      {label && <Link href={`/${segment}`} className="rounded-lg px-4 py-2 text-sm font-medium text-brand-700 ring-1 ring-inset ring-line hover:bg-subtle">Voir {label}</Link>}
    </div>
  );
}
