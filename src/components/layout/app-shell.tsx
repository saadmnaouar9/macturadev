"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, m as motion } from "framer-motion";
import type { Role } from "@prisma/client";
import { ChevronLeft } from "lucide-react";
import { SIDEBAR_DURATION, SIDEBAR_EASE, SIDEBAR_WIDTH, SidebarContent } from "./sidebar";
import { Tooltip } from "@/components/ui/tooltip";
import { Topbar } from "./topbar";
import { BreadcrumbProvider } from "./breadcrumbs";
import { CommandPalette } from "./command-palette";
import { TopProgress } from "./top-progress";
import type { NotificationItem } from "./notifications";

export interface ShellUser {
  name: string;
  email: string;
  role: Role;
  companyName: string;
}

const ease = [0.16, 1, 0.3, 1] as const;

export function AppShell({
  user,
  counts,
  notifications,
  initialCollapsed,
  canWrite,
  children,
}: {
  user: ShellUser;
  counts: { overdue: number; pendingQuotes: number; lateTasks: number };
  notifications: NotificationItem[];
  initialCollapsed: boolean;
  canWrite: boolean;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      document.cookie = `sidebar_collapsed=${!c ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
      return !c;
    });
  };

  return (
    <BreadcrumbProvider>
      <TopProgress />
      <div aria-hidden className="no-print pointer-events-none fixed inset-0 -z-[1] overflow-hidden">
      </div>
      <div className="flex min-h-dvh">
        {/* Barre latérale desktop */}
        <motion.div
          initial={false}
          animate={{ width: collapsed ? SIDEBAR_WIDTH.collapsed : SIDEBAR_WIDTH.expanded }}
          transition={{ duration: SIDEBAR_DURATION, ease: SIDEBAR_EASE }}
          style={{ willChange: "width" }}
          className="sticky top-0 z-40 hidden h-dvh shrink-0 lg:block"
        >
          <aside data-sidebar className="h-full overflow-hidden border-r border-line-soft bg-[var(--sidebar-bg)]">
            <SidebarContent user={user} collapsed={collapsed} counts={counts} />
          </aside>
          {/* Bouton replier / déplier : à cheval sur le bord de la barre, à hauteur du logo ; le chevron pivote avec l'animation */}
          <Tooltip content={collapsed ? "Déplier la barre latérale" : "Replier la barre latérale"} side="right">
            <button
              type="button"
              onClick={toggle}
              aria-label={collapsed ? "Déplier la barre latérale" : "Replier la barre latérale"}
              aria-expanded={!collapsed}
              className="absolute -right-3 top-4 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-[var(--sidebar-bg)] text-faint shadow-[var(--shadow-sm)] transition-colors hover:border-brand-500/60 hover:text-ink focus-visible:outline-offset-2"
            >
              <ChevronLeft className={`h-3.5 w-3.5 transition-transform duration-[400ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${collapsed ? "rotate-180" : ""}`} />
            </button>
          </Tooltip>
        </motion.div>

        {/* Barre latérale mobile */}
        <D.Root open={mobileOpen} onOpenChange={setMobileOpen}>
          <AnimatePresence>
            {mobileOpen && (
              <D.Portal forceMount>
                <D.Overlay asChild forceMount>
                  <motion.div className="fixed inset-0 z-50 bg-[#0b0a22]/70 backdrop-blur-[2px] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
                </D.Overlay>
                <D.Content asChild forceMount>
                  <motion.aside
                    data-sidebar
                    initial={{ x: "-100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "-100%", transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
                    transition={{ duration: 0.38, ease }}
                    className="fixed inset-y-0 left-0 z-50 w-[280px] bg-[var(--sidebar-bg)] shadow-2xl focus:outline-none lg:hidden"
                  >
                    <D.Title className="sr-only">Navigation</D.Title>
                    <D.Description className="sr-only">Menu principal de Mactura</D.Description>
                    <SidebarContent user={user} collapsed={false} counts={counts} onNavigate={() => setMobileOpen(false)} mobile />
                  </motion.aside>
                </D.Content>
              </D.Portal>
            )}
          </AnimatePresence>
        </D.Root>

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onOpenMenu={() => setMobileOpen(true)} onOpenSearch={() => setPaletteOpen(true)} notifications={notifications} canWrite={canWrite} />
          <main className="flex-1">{children}</main>
        </div>
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} canWrite={canWrite} />
    </BreadcrumbProvider>
  );
}
