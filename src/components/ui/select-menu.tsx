"use client";

import * as M from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { inputBase } from "@/components/ui/field";
import { cn } from "@/lib/utils";

export interface SelectMenuOption {
  value: string;
  label: string;
}

/**
 * Liste déroulante personnalisée (remplace le <select> natif, dont la liste ne peut pas être stylée) :
 * même aspect que les champs, liste dans le style des autres menus, option choisie cochée, navigation au clavier (flèches, lettres, Échap).
 * La valeur vide ("") est autorisée : elle sert d'option « Tous ».
 */
export function SelectMenu({
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectMenuOption[];
  ariaLabel: string;
  className?: string;
}) {
  const current = options.find((o) => o.value === value) ?? options[0];
  return (
    <M.Root>
      <M.Trigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          className={cn(inputBase, "group flex h-9 items-center justify-between gap-2 text-left data-[state=open]:border-brand-400 data-[state=open]:shadow-[var(--shadow-focus)]", className)}
        >
          <span className="truncate">{current?.label}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-faint transition-transform duration-200 group-data-[state=open]:rotate-180" />
        </button>
      </M.Trigger>
      <M.Portal>
        <M.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="pop scrollbar-thin z-50 max-h-[min(320px,var(--radix-dropdown-menu-content-available-height))] min-w-[var(--radix-dropdown-menu-trigger-width)] max-w-[360px] overflow-y-auto rounded-xl bg-popover p-1 shadow-[var(--shadow-ring),var(--shadow-lg)] focus:outline-none"
        >
          <M.RadioGroup value={value} onValueChange={onChange}>
            {options.map((o) => (
              <M.RadioItem
                key={o.value}
                value={o.value}
                className="flex w-full cursor-pointer select-none items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-ink-soft outline-none transition-colors data-[highlighted]:bg-subtle data-[highlighted]:text-ink data-[state=checked]:font-medium data-[state=checked]:text-ink"
              >
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                <M.ItemIndicator className="shrink-0">
                  <Check className="h-4 w-4 text-brand-700" strokeWidth={2.4} />
                </M.ItemIndicator>
              </M.RadioItem>
            ))}
          </M.RadioGroup>
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}
