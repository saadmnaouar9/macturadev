"use client";

import Link from "@/components/ui/fast-link";
import { usePathname, useSearchParams } from "next/navigation";
import { m as motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronsUpDown, LogOut, Settings, UserRound } from "lucide-react";
import { Logo, LogoMark } from "@/components/brand";
import { DropdownContent, DropdownItem, DropdownLabel, DropdownMenu, DropdownSeparator, DropdownTrigger } from "@/components/ui/dropdown";
import { Tooltip } from "@/components/ui/tooltip";
import { cn, initials } from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/status";
import { logoutAction } from "@/app/(auth)/actions";
import { can } from "@/lib/permissions";
import { NAV_BOTTOM, NAV_GROUPS, NAV_TOP, type NavGroup, type NavItem } from "./nav";
import type { ShellUser } from "./app-shell";

const ease = [0.32, 0.72, 0, 1] as const;

/** Largeurs de la barre (px) : `app-shell` anime la largeur ; tout le reste est calé dessus pour que les icônes ne bougent jamais. */
export const SIDEBAR_WIDTH = { expanded: 252, collapsed: 64 } as const;
/** Durée (s) et courbe communes à la largeur, au logo, aux marges et au chevron : tout reste synchronisé. */
export const SIDEBAR_DURATION = 0.4;
export const SIDEBAR_EASE = ease;
/** Géométrie (largeur, marges, hauteurs de groupes) : même durée et même courbe que la largeur de la barre. */
const SYNC = "duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)]";
/** Chorégraphie des textes : ils disparaissent vite AVANT que la barre ne se referme, et réapparaissent APRÈS qu'elle s'est ouverte (aucun texte tronqué en cours de route). */
const TEXT = (collapsed: boolean) => (collapsed ? "opacity-0 duration-150 ease-out" : "opacity-100 duration-200 ease-out delay-[160ms]");
const TEXT_REVERSE = (collapsed: boolean) => (collapsed ? "opacity-100 duration-200 ease-out delay-[160ms]" : "opacity-0 duration-100 ease-out");

function NavLink({ item, collapsed, active, count, onNavigate, layoutId }: { item: NavItem; collapsed: boolean; active: boolean; count?: number; onNavigate?: () => void; layoutId: string }) {
  const Icon = item.icon;
  const overdue = item.countKey === "overdue";
  // Le lien reste monté dans les deux états (icône à position fixe, libellé en fondu) : rien ne saute pendant l'animation de largeur.
  return (
    <Tooltip content={item.label} side="right" disabled={!collapsed}>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        aria-label={collapsed ? item.label : undefined}
        className={cn("group relative flex h-9 items-center gap-3 rounded-lg px-[11px] text-[13.5px] font-medium transition-colors duration-150", active ? "text-ink" : "text-muted hover:text-ink")}
      >
        {active && (
          <motion.span
            layoutId={layoutId}
            className="nav-active-pill absolute inset-0 rounded-lg bg-brand-500/25"
            transition={{ type: "spring", stiffness: 520, damping: 40 }}
          />
        )}
        {!active && <span className="absolute inset-0 rounded-lg bg-white/[0.035] opacity-0 transition-opacity group-hover:opacity-100" />}
        <Icon className={cn("relative h-[18px] w-[18px] shrink-0 transition-colors", active ? "text-brand-700" : "text-faint group-hover:text-ink-soft")} strokeWidth={active ? 2.2 : 1.9} />
        <span aria-hidden={collapsed} className={cn("relative min-w-0 flex-1 whitespace-nowrap transition-opacity", TEXT(collapsed))}>
          {item.label}
        </span>
        {!!count && (
          <>
            <span
              aria-hidden={collapsed}
              className={cn(
                "relative rounded-full px-1.5 py-px text-[11px] font-semibold tabular transition-opacity",
                TEXT(collapsed),
                overdue ? "bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200/70" : "bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200/70",
              )}
            >
              {count}
            </span>
            {/* Barre repliée : le badge devient une pastille sur l'icône (toujours visible) */}
            <span aria-hidden className={cn("absolute right-2 top-1.5 h-2 w-2 rounded-full ring-2 ring-[var(--sidebar-bg)] transition-opacity", TEXT_REVERSE(collapsed), overdue ? "bg-rose-500" : "bg-brand-500")} />
          </>
        )}
      </Link>
    </Tooltip>
  );
}

export function SidebarContent({
  user,
  collapsed,
  counts,
  onNavigate,
  mobile,
}: {
  user: ShellUser;
  collapsed: boolean;
  counts: { overdue: number; pendingQuotes: number; lateTasks: number };
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const layoutId = mobile ? "nav-active-mobile" : "nav-active";
  const allowed = (i: NavItem) => !i.perm || can(user.role, i.perm);
  const groups = useMemo(() => NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter(allowed) })).filter((g) => g.items.length), // eslint-disable-next-line react-hooks/exhaustive-deps
    [user.role]);
  const top = NAV_TOP.filter(allowed);
  const bottom = NAV_BOTTOM.filter(allowed);

  const isActive = (item: NavItem) => {
    const path = item.href.split("?")[0];
    if (path === "/parametres") {
      if (pathname !== "/parametres") return false;
      return item.href.includes("tab=equipe") ? tab === "equipe" : tab !== "equipe";
    }
    return pathname === path || pathname.startsWith(path + "/");
  };
  const activeGroup = groups.find((g) => g.items.some(isActive))?.id;
  const [open, setOpen] = useState<Record<string, boolean>>(() => (activeGroup ? { [activeGroup]: true } : { ventes: true }));
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("mactura:nav-open") ?? "{}");
      setOpen((o) => ({ ...saved, ...o }));
    } catch { /* stockage indisponible */ }
  }, []);
  useEffect(() => {
    if (activeGroup) setOpen((o) => (o[activeGroup] ? o : { ...o, [activeGroup]: true }));
  }, [activeGroup]);
  const toggle = (id: string) =>
    setOpen((o) => {
      const next = { ...o, [id]: !o[id] };
      try { localStorage.setItem("mactura:nav-open", JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });

  const link = (item: NavItem) => (
    <NavLink key={item.href} item={item} collapsed={collapsed} active={isActive(item)} count={item.countKey ? counts[item.countKey] : undefined} onNavigate={onNavigate} layoutId={layoutId} />
  );

  const renderGroup = (g: NavGroup & { items: NavItem[] }) => {
    const isOpen = !!open[g.id];
    const hasActive = g.id === activeGroup;
    return (
      <div key={g.id} className={cn("border-t transition-[padding,margin,border-color]", SYNC, collapsed ? "mt-1.5 border-white/[0.05] pt-2" : "border-transparent")}>
        {/* En-tête de groupe : se replie (hauteur → 0) quand la barre est réduite */}
        <div inert={collapsed} className={cn("grid transition-[grid-template-rows,opacity]", SYNC, collapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100")}>
          <div className="min-h-0 overflow-hidden">
            <button
              onClick={() => toggle(g.id)}
              aria-expanded={isOpen}
              className={cn("group flex h-9 w-full items-center gap-3 rounded-lg px-[11px] text-[13.5px] font-medium transition-colors hover:bg-white/[0.035]", hasActive ? "text-ink" : "text-muted hover:text-ink")}
            >
              <g.icon className={cn("h-[18px] w-[18px] shrink-0", hasActive ? "text-brand-700" : "text-faint group-hover:text-ink-soft")} strokeWidth={1.9} />
              <span className="flex-1 whitespace-nowrap text-left">{g.label}</span>
              <ChevronDown className={cn("h-4 w-4 text-faint transition-transform duration-200", isOpen && "rotate-180")} />
            </button>
          </div>
        </div>
        {/* Éléments : toujours montés ; barre réduite = toujours visibles et alignés sur la colonne d'icônes (retrait → 0) */}
        <div inert={!(isOpen || collapsed)} className={cn("grid transition-[grid-template-rows]", SYNC, isOpen || collapsed ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
          <div className="min-h-0 overflow-hidden">
            <div className={cn("space-y-0.5 border-l py-0.5 transition-[margin,padding,border-color]", SYNC, collapsed ? "ml-0 border-transparent pl-0" : "ml-[18px] border-white/[0.07] pl-2")}>{g.items.map(link)}</div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col">
      {/* Logo : les deux versions sont superposées et se fondent en même temps que la barre change de largeur (léger glissement horizontal) */}
      <Link href="/dashboard" onClick={onNavigate} className="relative block h-14 shrink-0" aria-label="Mactura — tableau de bord">
        <motion.span
          initial={false}
          animate={collapsed ? { opacity: 0, x: -14 } : { opacity: 1, x: 0 }}
          transition={{ duration: collapsed ? 0.15 : 0.28, ease: collapsed ? "easeOut" : ease, delay: collapsed ? 0 : 0.14 }}
          aria-hidden={collapsed}
          className="absolute left-4 top-1/2 flex -translate-y-1/2 items-center"
        >
          <Logo adaptive className="h-[22px]" />
        </motion.span>
        <motion.span
          initial={false}
          animate={collapsed ? { opacity: 1, x: 0 } : { opacity: 0, x: 14 }}
          transition={{ duration: collapsed ? 0.28 : 0.15, ease: collapsed ? ease : "easeOut", delay: collapsed ? 0.14 : 0 }}
          aria-hidden={!collapsed}
          className="absolute left-4 top-1/2 flex -translate-y-1/2 items-center"
        >
          <LogoMark adaptive />
        </motion.span>
      </Link>

      <div className="px-3 pb-3 pt-1">
        {/* Entreprise : avatar à gauche (position fixe : il ne bouge pas quand la barre se replie), nom et rôle en fondu */}
        <div className="flex items-center gap-3 overflow-hidden rounded-xl bg-white/[0.04] p-1 ring-1 ring-inset ring-white/[0.07] transition-colors hover:bg-white/[0.06]">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-[11px] font-bold tracking-wide text-white shadow-[var(--shadow-sm)]">
            {initials(user.companyName)}
          </div>
          <div aria-hidden={collapsed} className={cn("min-w-0 flex-1 whitespace-nowrap pr-2 transition-opacity", TEXT(collapsed))}>
            <p className="truncate text-[13.5px] font-semibold leading-tight tracking-tight text-ink">{user.companyName}</p>
            <p className="mt-0.5 truncate text-[11.5px] leading-tight text-muted">{ROLE_LABELS[user.role]}</p>
          </div>
        </div>
      </div>

      <nav className={cn("scrollbar-thin flex-1 space-y-0.5 overflow-y-auto overflow-x-hidden px-3 pb-2")} aria-label="Navigation principale">
        <div className="space-y-0.5">{top.map(link)}</div>
        {groups.map(renderGroup)}
        <div className={cn("space-y-0.5 border-t border-white/[0.05] pt-2 transition-[margin]", SYNC, collapsed ? "mt-3" : "mt-2")}>{bottom.map(link)}</div>
      </nav>

      <div className="border-t border-white/[0.05] p-3">
        <DropdownMenu>
          <DropdownTrigger asChild>
            <button className="group/user flex w-full items-center gap-2.5 overflow-hidden rounded-lg p-1 text-left transition-colors hover:bg-white/[0.05] data-[state=open]:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand-400/50">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500/20 text-[11px] font-semibold tracking-wide text-ink ring-1 ring-inset ring-white/10">
                {initials(user.name)}
              </span>
              <span aria-hidden={collapsed} className={cn("flex min-w-0 flex-1 items-center gap-2.5 whitespace-nowrap transition-opacity", TEXT(collapsed))}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-ink">{user.name}</span>
                  <span className="block truncate text-[11px] text-faint">{user.email}</span>
                </span>
                <ChevronsUpDown className="h-4 w-4 shrink-0 text-faint transition-colors group-hover/user:text-ink-soft" />
              </span>
            </button>
          </DropdownTrigger>
          <DropdownContent align="start" className="w-60">
            <DropdownLabel>{user.email}</DropdownLabel>
            <DropdownItem href="/parametres?tab=profil" onSelect={onNavigate}>
              <UserRound /> Mon profil
            </DropdownItem>
            <DropdownItem href="/parametres" onSelect={onNavigate}>
              <Settings /> Paramètres
            </DropdownItem>
            <DropdownSeparator />
            <DropdownItem danger onSelect={() => logoutAction()}>
              <LogOut /> Se déconnecter
            </DropdownItem>
          </DropdownContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
