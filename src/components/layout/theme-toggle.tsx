"use client";

import { Moon, Sun } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";

export const THEME_COOKIE = "mactura_theme";
export const THEME_EVENT = "mactura:theme";

/** Applique le thème : attribut sur <html> (lu par tout le CSS), cookie (lu côté serveur : aucun flash au rechargement) et évènement (ex. couleur des notifications). */
function applyTheme(next: "light" | "dark") {
  document.documentElement.dataset.theme = next;
  document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }));
}

/**
 * Bascule clair / sombre, instantanée : aucune animation de page (ni révélation circulaire, ni fondu) qui puisse scintiller ou coûter du rendu.
 * Les transitions de couleur des composants sont suspendues le temps d'une image (classe `theme-switching`), pour que tout change d'un seul coup.
 */
export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.classList.add("theme-switching");
    applyTheme(next);
    // Retire la suspension après deux images : le style du nouveau thème est alors peint
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
  };

  return (
    <Tooltip content="Mode clair / sombre">
      <button
        type="button"
        onClick={toggle}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink"
        aria-label="Basculer entre le mode clair et le mode sombre"
      >
        {/* Les deux icônes sont rendues, superposées ; le CSS les fait pivoter et se fondre l'une dans l'autre : aucun écart d'hydratation */}
        <span className="relative block h-[18px] w-[18px]" aria-hidden>
          <Sun data-keep-transition className="absolute inset-0 h-[18px] w-[18px] transition-all duration-500 ease-out [[data-theme=light]_&]:-rotate-90 [[data-theme=light]_&]:scale-50 [[data-theme=light]_&]:opacity-0" />
          <Moon data-keep-transition className="absolute inset-0 h-[18px] w-[18px] rotate-90 scale-50 opacity-0 transition-all duration-500 ease-out [[data-theme=light]_&]:rotate-0 [[data-theme=light]_&]:scale-100 [[data-theme=light]_&]:opacity-100" />
        </span>
      </button>
    </Tooltip>
  );
}
