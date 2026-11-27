"use client";

import Image from "next/image";
import { m as motion } from "framer-motion";
import { cn } from "@/lib/utils";

/** Bandeau de couverture : une version par thème. Pour changer l'image, remplacez ces deux fichiers (1600 × 320 px conseillés, même nom) ou modifiez les chemins. */
export const PROFILE_COVER = { dark: "/brand/profile-cover.jpg", light: "/brand/profile-cover-light.jpg" } as const;

/** Bandeau de couverture partagé (profil, équipe, fiche client) : image décorative, rognée sur toute la largeur, apparition en douceur. */
export function CoverBanner({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-[#0b0a22]", className)} aria-hidden>
      <motion.div initial={{ scale: 1.06, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0">
        <Image src={PROFILE_COVER.dark} alt="" fill priority sizes="(min-width: 1024px) 900px, 100vw" className="object-cover [[data-theme=light]_&]:hidden" />
        <Image src={PROFILE_COVER.light} alt="" fill priority sizes="(min-width: 1024px) 900px, 100vw" className="hidden object-cover [[data-theme=light]_&]:block" />
      </motion.div>
    </div>
  );
}
