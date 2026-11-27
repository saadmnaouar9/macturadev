"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { Building2, Check, Crown, Eye, EyeOff, FileCog, KeyRound, Landmark, Pencil, Percent, Plus, ShieldCheck, Star, Trash2, UserPlus, UserRound, Users } from "lucide-react";
import type { Role } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { useConfirm } from "@/components/ui/confirm";
import { useForm } from "@/hooks/use-form";
import { formatRate, parseRate } from "@/lib/money";
import { ROLE_LABELS } from "@/lib/status";
import { MOROCCAN_CITIES } from "@/lib/cities";
import { cn, initials } from "@/lib/utils";
import { addMember, changePassword, deleteTaxRate, removeMember, saveTaxRate, updateCompany, updateDocumentSettings, updateMemberRole, updateProfile } from "@/app/(app)/parametres/actions";

const ease = [0.16, 1, 0.3, 1] as const;

type Str<T> = { [K in keyof T]: string } & { [k: string]: unknown };

interface Props {
  initialTab: string;
  company: Record<string, string>;
  documents: Record<string, string>;
  taxRates: { id: string; name: string; rate: number; isDefault: boolean }[];
  members: { id: string; role: Role; user: { id: string; name: string; email: string }; isMe: boolean }[];
  profile: { name: string; email: string };
  usage: { invoices: number; quotes: number; customers: number };
  perms: { settings: boolean; members: boolean };
}

const TABS = [
  { id: "entreprise", label: "Entreprise", icon: Building2 },
  { id: "documents", label: "Documents", icon: FileCog },
  { id: "tva", label: "TVA", icon: Percent },
  { id: "equipe", label: "Équipe", icon: Users },
  { id: "profil", label: "Profil", icon: UserRound },
];

function Section({ title, description, children, footer }: { title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      <div className="p-5">{children}</div>
      {footer && <div className="flex justify-end gap-2 border-t border-line-soft bg-canvas/50 px-5 py-3">{footer}</div>}
    </Card>
  );
}

/** Formulaire de paramètres : une seule surface, des groupes séparés par un filet et une barre d'enregistrement unique. */
function SettingsForm({ children, footer, hint }: { children: React.ReactNode; footer?: React.ReactNode; hint?: string }) {
  return (
    <Card className="@container">
      <div className="divide-y divide-line-soft">{children}</div>
      {footer && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-5 py-3.5 sm:px-6">
          <p className="text-xs text-muted">{hint}</p>
          {footer}
        </div>
      )}
    </Card>
  );
}

/** Groupe de champs : titre et explication à gauche, champs à droite (empilés sur les largeurs étroites). */
function SettingsGroup({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 px-5 py-6 sm:px-6 @2xl:grid-cols-[220px_minmax(0,1fr)]">
      <div>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {description && <p className="mt-1 text-[13px] leading-relaxed text-muted">{description}</p>}
      </div>
      <div>{children}</div>
    </section>
  );
}

function CompanyTab({ initial, canEdit }: { initial: Record<string, string>; canEdit: boolean }) {
  const router = useRouter();
  const { values, set, errors, pending, submit } = useForm<Str<typeof initial>>(initial as Str<typeof initial>);
  const f = (k: string, label: string, opts: { hint?: string; placeholder?: string; mono?: boolean; numeric?: boolean; span?: boolean; dir?: "rtl"; list?: string } = {}) => (
    <Field label={label} hint={opts.hint} error={errors[k]} className={opts.span ? "sm:col-span-2" : undefined}>
      {(p) => (
        <Input
          {...p}
          disabled={!canEdit}
          dir={opts.dir}
          list={opts.list}
          inputMode={opts.numeric ? "numeric" : undefined}
          value={values[k] as string}
          onChange={(e) => set(k, opts.numeric ? e.target.value.replace(/[^\d\s]/g, "") : e.target.value)}
          placeholder={opts.placeholder}
          className={cn(opts.mono && "font-mono text-[13px] tracking-wide", opts.dir === "rtl" && "text-right")}
        />
      )}
    </Field>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(() => updateCompany(values)); }} noValidate>
      <SettingsForm footer={canEdit && <Button type="submit" loading={pending}>Enregistrer les modifications</Button>} hint="Ces informations apparaissent sur vos devis et factures.">
        <SettingsGroup title="Identité" description="Affichée en en-tête de vos devis et factures.">
          <div className="grid gap-4 sm:grid-cols-2">
            {f("name", "Raison sociale", { span: true })}
            {f("legalForm", "Forme juridique", { placeholder: "SARL, SA, SARL AU, auto-entrepreneur…" })}
            {f("capital", "Capital social", { placeholder: "100 000 DH" })}
            {f("nameAr", "Raison sociale en arabe", { dir: "rtl", span: true, placeholder: "الاسم التجاري" })}
          </div>
        </SettingsGroup>
        <SettingsGroup title="Identifiants légaux" description="Mentions obligatoires sur les factures au Maroc.">
          <div className="grid gap-4 sm:grid-cols-2">
            {f("ice", "ICE", { hint: "15 chiffres", mono: true, numeric: true })}
            {f("taxId", "Identifiant fiscal (IF)", { mono: true, numeric: true })}
            {f("rc", "Registre de commerce (RC)", { mono: true })}
            {f("rcCity", "Tribunal du RC", { placeholder: "Casablanca", list: "settings-cities" })}
            {f("patente", "Taxe professionnelle (patente)", { mono: true })}
            {f("cnss", "CNSS", { mono: true })}
          </div>
        </SettingsGroup>
        <SettingsGroup title="Coordonnées" description="Adresse et contacts imprimés sur vos documents.">
          <div className="grid gap-4 sm:grid-cols-2">
            {f("address", "Adresse", { span: true })}
            {f("city", "Ville", { list: "settings-cities" })}
            {f("postalCode", "Code postal", { numeric: true })}
            {f("phone", "Téléphone")}
            {f("email", "E-mail")}
            {f("website", "Site web", { span: true })}
          </div>
          <datalist id="settings-cities">{MOROCCAN_CITIES.map((c) => <option key={c} value={c} />)}</datalist>
        </SettingsGroup>
        <SettingsGroup title="Coordonnées bancaires" description="Affichées sur vos factures pour faciliter les virements.">
          <div className="grid gap-4 sm:grid-cols-2">
            {f("bankName", "Banque", { placeholder: "Attijariwafa Bank, BMCE, CIH…" })}
            {f("rib", "RIB", { hint: "24 chiffres", mono: true, numeric: true })}
          </div>
        </SettingsGroup>
      </SettingsForm>
    </form>
  );
}

function DocumentsTab({ initial, taxRates, canEdit }: { initial: Record<string, string>; taxRates: Props["taxRates"]; canEdit: boolean }) {
  const router = useRouter();
  const { values, set, errors, pending, submit } = useForm<Str<typeof initial>>(initial as Str<typeof initial>);
  const year = new Date().getFullYear();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit(() => updateDocumentSettings({ ...values, defaultTaxRate: Number(values.defaultTaxRate) }));
      }}
    >
      <SettingsForm footer={canEdit && <Button type="submit" loading={pending}>Enregistrer</Button>} hint="S'applique aux nouveaux documents. Les documents existants ne sont pas modifiés.">
        <SettingsGroup title="Factures" description="Numérotation (séquence continue par année, attribuée automatiquement), délai de paiement et textes pré-remplis.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Préfixe des factures" error={errors.invoicePrefix} hint={`Exemple : ${values.invoicePrefix || "FAC"}-${year}-0001`}>
              {(p) => <Input {...p} disabled={!canEdit} value={values.invoicePrefix as string} onChange={(e) => set("invoicePrefix", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} maxLength={8} className="font-mono" />}
            </Field>
            <Field label="Délai de paiement" error={errors.defaultPaymentDays}>
              {(p) => <Input {...p} disabled={!canEdit} inputMode="numeric" value={values.defaultPaymentDays as string} onChange={(e) => set("defaultPaymentDays", e.target.value.replace(/\D/g, ""))} trailing="jours" />}
            </Field>
            <Field label="Note des factures" error={errors.invoiceNotes}>
              {(p) => <Textarea {...p} disabled={!canEdit} rows={4} value={values.invoiceNotes as string} onChange={(e) => set("invoiceNotes", e.target.value)} />}
            </Field>
            <Field label="Conditions des factures" error={errors.invoiceTerms}>
              {(p) => <Textarea {...p} disabled={!canEdit} rows={4} value={values.invoiceTerms as string} onChange={(e) => set("invoiceTerms", e.target.value)} />}
            </Field>
          </div>
        </SettingsGroup>
        <SettingsGroup title="Devis" description="Numérotation, durée de validité et textes pré-remplis, modifiables à la création de chaque devis.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Préfixe des devis" error={errors.quotePrefix} hint={`Exemple : ${values.quotePrefix || "DEV"}-${year}-0001`}>
              {(p) => <Input {...p} disabled={!canEdit} value={values.quotePrefix as string} onChange={(e) => set("quotePrefix", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} maxLength={8} className="font-mono" />}
            </Field>
            <Field label="Validité des devis" error={errors.quoteValidityDays}>
              {(p) => <Input {...p} disabled={!canEdit} inputMode="numeric" value={values.quoteValidityDays as string} onChange={(e) => set("quoteValidityDays", e.target.value.replace(/\D/g, ""))} trailing="jours" />}
            </Field>
            <Field label="Note des devis" error={errors.quoteNotes}>
              {(p) => <Textarea {...p} disabled={!canEdit} rows={4} value={values.quoteNotes as string} onChange={(e) => set("quoteNotes", e.target.value)} />}
            </Field>
            <Field label="Conditions des devis" error={errors.quoteTerms}>
              {(p) => <Textarea {...p} disabled={!canEdit} rows={4} value={values.quoteTerms as string} onChange={(e) => set("quoteTerms", e.target.value)} />}
            </Field>
          </div>
        </SettingsGroup>
        <SettingsGroup title="TVA" description="Taux appliqué par défaut aux nouvelles lignes de devis et de factures.">
          <div className="max-w-xs">
            <Field label="TVA par défaut" error={errors.defaultTaxRate}>
              {(p) => (
                <Select {...p} disabled={!canEdit} value={values.defaultTaxRate as string} onChange={(e) => set("defaultTaxRate", e.target.value)}>
                  {taxRates.map((t) => <option key={t.id} value={t.rate}>{t.name}</option>)}
                </Select>
              )}
            </Field>
          </div>
        </SettingsGroup>
      </SettingsForm>
    </form>
  );
}

function TaxTab({ taxRates, canEdit }: { taxRates: Props["taxRates"]; canEdit: boolean }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [rate, setRate] = useState("");
  const add = () => {
    const bp = parseRate(rate);
    if (bp === null || bp > 10000) return toast.error("Taux invalide (0 à 100 %)");
    start(async () => {
      const res = await saveTaxRate(null, { name: name || `TVA ${formatRate(bp)} %`, rate: bp });
      if (res.ok) { toast.success(res.message); setName(""); setRate(""); } else toast.error(res.error);
    });
  };
  const def = taxRates.find((t) => t.isDefault);
  return (
    <div className="space-y-4">
      {/* En-tête */}
      <motion.section initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }} className="relative overflow-hidden rounded-xl border border-line-soft bg-surface shadow-[var(--shadow-sm)]">
        <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <Percent className="h-6 w-6 text-muted" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold tracking-tight text-ink">Taux de TVA</h2>
            <p className="mt-0.5 text-[13px] text-muted">Configurez les taux applicables à votre activité (taux marocains standards : 20 %, 14 %, 10 %, 7 %, exonéré). Les documents existants conservent leur taux.</p>
          </div>
        </div>
        <div className="relative flex flex-wrap items-center gap-2 border-t border-line-soft bg-canvas/40 px-5 py-3 sm:px-6">
          <span className="mr-1 text-2xl font-semibold tabular text-ink">{taxRates.length}</span>
          <span className="mr-3 text-[13px] text-muted">taux configuré{taxRates.length > 1 ? "s" : ""}</span>
          {def && <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/12 px-2.5 py-1 text-xs font-semibold text-amber-700"><Star className="h-3 w-3" /> Par défaut : {formatRate(def.rate)} %</span>}
        </div>
      </motion.section>

      {/* Taux */}
      <ul className="grid gap-3 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {taxRates.map((t, i) => (
            <motion.li key={t.id} layout initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.35, delay: Math.min(i * 0.05, 0.3), ease }} className={cn("group flex items-center gap-4 rounded-xl border bg-surface p-4 shadow-[var(--shadow-xs)] transition-shadow duration-200 hover:shadow-[var(--shadow-md)]", t.isDefault ? "border-brand-500/40 ring-1 ring-brand-500/20" : "border-line-soft")}>
              <span className={cn("flex h-14 w-[76px] shrink-0 items-center justify-center rounded-lg text-lg font-semibold tabular tracking-tight", t.isDefault ? "bg-brand-500 text-white" : "text-muted")}>{formatRate(t.rate)} %</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{t.name}</span>
                <span className="block text-xs text-muted">{t.isDefault ? "Appliqué par défaut aux nouveaux documents" : "Disponible dans les documents"}</span>
              </span>
              {t.isDefault ? <Badge tone="brand" dot={false}><Star className="h-3 w-3" /> Par défaut</Badge> : canEdit && (
                <button
                  onClick={async () => {
                    if (!(await confirm({ title: `Supprimer « ${t.name} » ?`, description: "Le taux ne sera plus proposé. Les documents existants ne sont pas modifiés.", confirmLabel: "Supprimer", danger: true }))) return;
                    const res = await deleteTaxRate(t.id);
                    if (res.ok) { toast.success(res.message); } else toast.error(res.error);
                  }}
                  className="rounded-xl p-2 text-faint transition-colors hover:bg-rose-500/10 hover:text-rose-600"
                  aria-label={`Supprimer ${t.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {/* Ajout d'un taux */}
      {canEdit && (
        <motion.form initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.25, ease }} onSubmit={(e) => { e.preventDefault(); add(); }} className="rounded-xl border border-dashed border-line bg-canvas/40 p-4 sm:p-5">
          <p className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink"><span className="flex h-6 w-6 items-center justify-center rounded-lg text-brand-600"><Plus className="h-3.5 w-3.5" /></span> Ajouter un taux</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Libellé (ex. TVA réduite)" aria-label="Libellé du taux" />
            <div className="sm:w-36"><Input value={rate} onChange={(e) => setRate(e.target.value)} inputMode="decimal" placeholder="Taux" trailing="%" aria-label="Taux en pourcentage" /></div>
            <Button type="submit" loading={pending} disabled={!rate}><Plus className="h-4 w-4" /> Ajouter</Button>
          </div>
        </motion.form>
      )}
    </div>
  );
}

/** Bandeau de couverture : une version par thème. Pour changer l'image, remplacez ces deux fichiers (1600 × 320 px conseillés, même nom) ou modifiez les chemins. */
const PROFILE_COVER = { dark: "/brand/profile-cover.jpg", light: "/brand/profile-cover-light.jpg" } as const;

/** Bandeau de couverture partagé (profil, équipe) : image décorative, rognée sur toute la largeur, apparition en douceur. */
function CoverBanner({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-[#0b0a22]", className)} aria-hidden>
      <motion.div initial={{ scale: 1.06, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease }} className="absolute inset-0">
        <Image src={PROFILE_COVER.dark} alt="" fill priority sizes="(min-width: 1024px) 900px, 100vw" className="object-cover [[data-theme=light]_&]:hidden" />
        <Image src={PROFILE_COVER.light} alt="" fill priority sizes="(min-width: 1024px) 900px, 100vw" className="hidden object-cover [[data-theme=light]_&]:block" />
      </motion.div>
    </div>
  );
}

/** Pastilles neutres de l'onglet Équipe (icône de rôle, étiquette de rôle) */
const TILE = "bg-subtle text-ink-soft ring-1 ring-inset ring-line-soft";
const CHIP = "bg-subtle text-ink-soft ring-1 ring-inset ring-line-soft";

function TeamTab({ members, canManage }: { members: Props["members"]; canManage: boolean }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const { values, set, setValues, errors, pending, submit } = useForm({ name: "", email: "", role: "MEMBER", password: "" });
  const ROLE_UI: Record<Role, { icon: typeof Crown; bubble: string; chip: string; avatar: string }> = {
    OWNER: { icon: Crown, bubble: TILE, chip: CHIP, avatar: "bg-brand-500" },
    ADMIN: { icon: ShieldCheck, bubble: TILE, chip: CHIP, avatar: "bg-brand-500" },
    MEMBER: { icon: Pencil, bubble: TILE, chip: CHIP, avatar: "bg-brand-500" },
    VIEWER: { icon: Eye, bubble: TILE, chip: CHIP, avatar: "bg-brand-500" },
  };
  const count = (r: Role) => members.filter((m) => m.role === r).length;
  const roleCards: { role: Role; title: string; desc: string }[] = [
    { role: "ADMIN", title: "Administrateur", desc: "Tout, y compris les paramètres" },
    { role: "MEMBER", title: "Membre", desc: "Créer et modifier" },
    { role: "VIEWER", title: "Lecture seule", desc: "Consulter uniquement" },
  ];
  const openAdd = () => { setValues({ name: "", email: "", role: "MEMBER", password: "" }); setOpen(true); };
  return (
    <>
      <div className="space-y-4">
        {/* En-tête : bandeau, titre, action, résumé de l'équipe */}
        <motion.section initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }} className="overflow-hidden rounded-xl border border-line-soft bg-surface shadow-[var(--shadow-sm)] transition-shadow duration-300 hover:shadow-[var(--shadow-md)]">
          <CoverBanner className="h-24 sm:h-32" />
          <div className="flex flex-col gap-4 px-5 pb-5 sm:px-6 md:flex-row md:items-end md:gap-5">
            <motion.span initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.12, ease }} className="relative z-10 -mt-8 flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-[var(--shadow-md)] ring-4 ring-surface sm:-mt-10 sm:h-20 sm:w-20">
              <Users className="h-7 w-7 sm:h-8 sm:w-8" />
            </motion.span>
            <div className="min-w-0 flex-1 md:pb-0.5">
              <h2 className="text-xl font-semibold tracking-tight text-ink">Équipe</h2>
              <p className="mt-0.5 text-[13px] text-muted">Chaque membre accède uniquement aux données de cette entreprise, selon son rôle.</p>
            </div>
            {canManage && <Button onClick={openAdd} className="md:mb-0.5"><UserPlus className="h-4 w-4" /> Ajouter un membre</Button>}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line-soft bg-canvas/40 px-5 py-3 sm:px-6">
            <span className="mr-1 text-2xl font-semibold tabular text-ink">{members.length}</span>
            <span className="mr-3 text-[13px] text-muted">membre{members.length > 1 ? "s" : ""}</span>
            {(["OWNER", "ADMIN", "MEMBER", "VIEWER"] as Role[]).filter((r) => count(r) > 0).map((r) => {
              const R = ROLE_UI[r];
              return <span key={r} className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", R.chip)}><R.icon className="h-3 w-3" />{count(r)} {ROLE_LABELS[r]}</span>;
            })}
          </div>
        </motion.section>

        {/* Rôles et droits */}
        <div className="grid gap-3 sm:grid-cols-3">
          {roleCards.map((r, i) => {
            const R = ROLE_UI[r.role];
            return (
              <motion.div key={r.role} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.06, duration: 0.4, ease }} className="flex items-center gap-3.5 rounded-xl border border-line-soft bg-surface p-4 shadow-[var(--shadow-xs)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]">
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", R.bubble)}><R.icon className="h-5 w-5" /></span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold text-ink">{r.title}</span>
                  <span className="block text-xs text-muted">{r.desc}</span>
                </span>
              </motion.div>
            );
          })}
        </div>

        {/* Membres */}
        <motion.ul initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.2 } } }} className="grid gap-3 sm:grid-cols-2">
          {members.map((m) => {
            const R = ROLE_UI[m.role];
            const editable = canManage && m.role !== "OWNER" && !m.isMe;
            return (
              <motion.li key={m.id} variants={{ hidden: { opacity: 0, y: 14, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease } } }} className="group flex flex-col gap-4 rounded-xl border border-line-soft bg-surface p-4 shadow-[var(--shadow-xs)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]">
                <div className="flex items-center gap-3.5">
                  <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-semibold text-white shadow-[var(--shadow-xs)]", R.avatar)}>{initials(m.user.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-ink">{m.user.name}</span>
                      {m.isMe && <span className="shrink-0 rounded-full bg-brand-500/12 px-2 py-0.5 text-[10.5px] font-semibold text-brand-700">Vous</span>}
                    </span>
                    <span className="block truncate text-xs text-muted">{m.user.email}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-line-soft pt-3">
                  {editable ? (
                    <>
                      <Select
                        aria-label={`Rôle de ${m.user.name}`}
                        value={m.role}
                        onChange={async (e) => {
                          const res = await updateMemberRole(m.id, e.target.value);
                          if (res.ok) { toast.success(res.message); } else toast.error(res.error);
                        }}
                        className="h-9 min-w-0 flex-1 rounded-xl text-[13px]"
                      >
                        <option value="ADMIN">{ROLE_LABELS.ADMIN}</option>
                        <option value="MEMBER">{ROLE_LABELS.MEMBER}</option>
                        <option value="VIEWER">{ROLE_LABELS.VIEWER}</option>
                      </Select>
                      <button
                        onClick={async () => {
                          if (!(await confirm({ title: `Retirer ${m.user.name} ?`, description: "Cette personne perdra immédiatement l'accès à l'espace.", confirmLabel: "Retirer", danger: true }))) return;
                          const res = await removeMember(m.id);
                          if (res.ok) { toast.success(res.message); } else toast.error(res.error);
                        }}
                        className="rounded-xl p-2 text-faint transition-colors hover:bg-rose-500/10 hover:text-rose-600"
                        aria-label={`Retirer ${m.user.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold", R.chip)}><R.icon className="h-3.5 w-3.5" />{ROLE_LABELS[m.role]}</span>
                  )}
                </div>
              </motion.li>
            );
          })}
        </motion.ul>
      </div>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Ajouter un membre"
        description="Communiquez-lui son mot de passe provisoire de manière sécurisée."
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Annuler</Button><Button loading={pending} onClick={() => submit(() => addMember(values), { onSuccess: () => { setOpen(false); } })}>Ajouter</Button></>}
      >
        <div className="space-y-4">
          <Field label="Nom complet" required error={errors.name}>{(p) => <Input {...p} autoFocus value={values.name} onChange={(e) => set("name", e.target.value)} />}</Field>
          <Field label="E-mail" required error={errors.email}>{(p) => <Input {...p} type="email" value={values.email} onChange={(e) => set("email", e.target.value)} />}</Field>
          <Field label="Rôle" required>
            {(p) => (
              <Select {...p} value={values.role} onChange={(e) => set("role", e.target.value)}>
                <option value="ADMIN">{ROLE_LABELS.ADMIN}</option>
                <option value="MEMBER">{ROLE_LABELS.MEMBER}</option>
                <option value="VIEWER">{ROLE_LABELS.VIEWER}</option>
              </Select>
            )}
          </Field>
          <Field label="Mot de passe provisoire" required hint="8 caractères minimum, avec lettres et chiffres" error={errors.password}>{(p) => <Input {...p} type="password" autoComplete="new-password" value={values.password} onChange={(e) => set("password", e.target.value)} />}</Field>
        </div>
      </Dialog>
    </>
  );
}

/** Carte de formulaire du profil : en-tête (icône neutre, titre, description) séparé du contenu, pied d'actions ; légère élévation au survol */
function ProfileCard({ icon: Icon, title, description, footer, children, delay = 0 }: { icon: typeof UserRound; title: string; description?: string; tone?: string; footer: React.ReactNode; children: React.ReactNode; delay?: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease }}
      className="overflow-hidden rounded-xl border border-line-soft bg-surface shadow-[var(--shadow-sm)] transition-shadow duration-300 hover:shadow-[var(--shadow-md)]"
    >
      <div className="flex items-center gap-3.5 border-b border-line-soft px-5 py-4 sm:px-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-subtle text-ink-soft ring-1 ring-inset ring-line-soft"><Icon className="h-[18px] w-[18px]" /></span>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h3>
          {description && <p className="text-[13px] text-muted">{description}</p>}
        </div>
      </div>
      <div className="px-5 py-5 sm:px-6 sm:py-6">{children}</div>
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line-soft bg-canvas/40 px-5 py-3.5 sm:px-6">{footer}</div>
    </motion.section>
  );
}

/** Force indicative du mot de passe (affichage uniquement : les règles réelles restent celles du serveur) */
function strengthOf(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;
  return score;
}
const STRENGTH = [
  { label: "Trop court", bar: "bg-rose-500", text: "text-rose-600" },
  { label: "Faible", bar: "bg-rose-500", text: "text-rose-600" },
  { label: "Moyen", bar: "bg-amber-500", text: "text-amber-600" },
  { label: "Bon", bar: "bg-emerald-500", text: "text-emerald-600" },
  { label: "Excellent", bar: "bg-emerald-500", text: "text-emerald-600" },
];

function ProfileTab({ profile, role }: { profile: Props["profile"]; role?: Role }) {
  const prof = useForm(profile);
  const pw = useForm({ current: "", next: "", confirm: "" });
  const [show, setShow] = useState(false);
  const pwType = show ? "text" : "password";
  const strength = strengthOf(pw.values.next);
  const S = STRENGTH[pw.values.next ? strength : 0];
  const matches = pw.values.confirm.length > 0 && pw.values.confirm === pw.values.next;
  return (
    <div className="space-y-5">
      {/* Identité : bandeau de couverture, puis fiche de profil dont l'avatar chevauche le bandeau */}
      <motion.section
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
        className="overflow-hidden rounded-xl border border-line-soft bg-surface shadow-[var(--shadow-sm)] transition-shadow duration-300 hover:shadow-[var(--shadow-md)]"
      >
        <CoverBanner className="h-32 sm:h-40 lg:h-48" />
        <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:gap-5 sm:px-6 sm:pb-6">
          <motion.span
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease }}
            className="relative z-10 -mt-10 flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-brand-500 text-2xl font-semibold text-white shadow-[var(--shadow-md)] ring-4 ring-surface sm:-mt-12 sm:h-24 sm:w-24 sm:text-3xl"
          >
            {initials(profile.name)}
          </motion.span>
          <div className="min-w-0 flex-1 sm:pb-1">
            <h2 className="truncate text-xl font-semibold tracking-tight text-ink">{profile.name}</h2>
            <p className="truncate text-[13px] text-muted">{profile.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:pb-1">
            {role && <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/12 px-3 py-1.5 text-xs font-semibold text-brand-700"><ShieldCheck className="h-3.5 w-3.5" />{ROLE_LABELS[role]}</span>}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-700"><Check className="h-3.5 w-3.5" />Compte sécurisé</span>
          </div>
        </div>
      </motion.section>

      <form onSubmit={(e) => { e.preventDefault(); prof.submit(() => updateProfile(prof.values)); }} noValidate>
        <ProfileCard icon={UserRound} title="Mon profil" description="Vos informations personnelles et votre e-mail de connexion." tone="text-muted" delay={0.08} footer={<Button type="submit" loading={prof.pending}>Enregistrer</Button>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom complet" error={prof.errors.name}>{(p) => <Input {...p} value={prof.values.name} onChange={(e) => prof.set("name", e.target.value)} />}</Field>
            <Field label="E-mail de connexion" error={prof.errors.email}>{(p) => <Input {...p} type="email" value={prof.values.email} onChange={(e) => prof.set("email", e.target.value)} />}</Field>
          </div>
        </ProfileCard>
      </form>

      <form onSubmit={(e) => { e.preventDefault(); pw.submit(() => changePassword(pw.values), { onSuccess: () => pw.setValues({ current: "", next: "", confirm: "" }) }); }} noValidate>
        <ProfileCard
          icon={KeyRound}
          title="Mot de passe"
          description="Le changement déconnecte vos autres appareils."
          tone="text-muted"
          delay={0.16}
          footer={
            <>
              <button type="button" onClick={() => setShow((v) => !v)} className="mr-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-subtle hover:text-ink" aria-pressed={show}>
                {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {show ? "Masquer" : "Afficher"} les mots de passe
              </button>
              <Button type="submit" loading={pw.pending}><KeyRound className="h-4 w-4" /> Modifier le mot de passe</Button>
            </>
          }
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Mot de passe actuel" error={pw.errors.current}>{(p) => <Input {...p} type={pwType} autoComplete="current-password" value={pw.values.current} onChange={(e) => pw.set("current", e.target.value)} />}</Field>
            <Field label="Nouveau mot de passe" error={pw.errors.next}>{(p) => <Input {...p} type={pwType} autoComplete="new-password" value={pw.values.next} onChange={(e) => pw.set("next", e.target.value)} />}</Field>
            <Field label="Confirmation" error={pw.errors.confirm}>{(p) => <Input {...p} type={pwType} autoComplete="new-password" value={pw.values.confirm} onChange={(e) => pw.set("confirm", e.target.value)} />}</Field>
          </div>
          <div className="mt-4">
            <div className="flex items-center gap-3">
              <div className="flex flex-1 gap-1.5" role="img" aria-label={`Force du mot de passe : ${S.label}`}>
                {[1, 2, 3, 4].map((n) => (
                  <span key={n} className="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle">
                    <motion.span className={cn("block h-full rounded-full", S.bar)} initial={false} animate={{ width: pw.values.next && strength >= n ? "100%" : "0%" }} transition={{ duration: 0.3, ease }} />
                  </span>
                ))}
              </div>
              <span className={cn("w-20 text-right text-xs font-semibold", pw.values.next ? S.text : "text-faint")}>{pw.values.next ? S.label : "—"}</span>
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span>8 caractères minimum, avec lettres et chiffres.</span>
              {matches && <span className="inline-flex items-center gap-1 font-medium text-emerald-600"><Check className="h-3 w-3" /> Les mots de passe correspondent</span>}
            </p>
          </div>
        </ProfileCard>
      </form>
    </div>
  );
}

export function SettingsView(props: Props) {
  const tabs = TABS;
  const [tab, setTab] = useState(tabs.some((t) => t.id === props.initialTab) ? props.initialTab : "entreprise");
  return (
    <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav className="scrollbar-thin -mx-1 flex gap-1 overflow-x-auto px-1 lg:sticky lg:top-20 lg:mx-0 lg:flex-col lg:self-start lg:px-0" aria-label="Sections des paramètres">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={cn("relative flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors", tab === t.id ? "text-ink" : "text-muted hover:text-ink")}
          >
            {tab === t.id && <motion.span layoutId="settings-tab" className="absolute inset-0 rounded-lg bg-surface shadow-[0_0_0_1px_var(--color-line),var(--shadow-xs)]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            <t.icon className={cn("relative h-4 w-4", tab === t.id ? "text-brand-700" : "text-faint")} />
            <span className="relative">{t.label}</span>
          </button>
        ))}
        <div className="mt-4 hidden rounded-xl bg-surface p-4 text-xs text-muted shadow-[var(--shadow-ring)] lg:block">
          <p className="flex items-center gap-1.5 font-medium text-ink-soft"><Landmark className="h-3.5 w-3.5" /> Votre espace</p>
          <p className="mt-2 tabular">{props.usage.customers} clients · {props.usage.quotes} devis · {props.usage.invoices} factures</p>
          <p className="mt-1 flex items-center gap-1 text-emerald-700"><Check className="h-3 w-3" /> Données isolées et sécurisées</p>
        </div>
      </nav>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25, ease }}>
          {!props.perms.settings && (tab === "entreprise" || tab === "documents" || tab === "tva") && (
            <p className="mb-4 rounded-lg bg-amber-50 px-4 py-2.5 text-[13px] text-amber-800 ring-1 ring-inset ring-amber-200">Lecture seule : seuls les administrateurs peuvent modifier ces paramètres.</p>
          )}
          {tab === "entreprise" && <CompanyTab initial={props.company} canEdit={props.perms.settings} />}
          {tab === "documents" && <DocumentsTab initial={props.documents} taxRates={props.taxRates} canEdit={props.perms.settings} />}
          {tab === "tva" && <TaxTab taxRates={props.taxRates} canEdit={props.perms.settings} />}
          {tab === "equipe" && <TeamTab members={props.members} canManage={props.perms.members} />}
          {tab === "profil" && <ProfileTab profile={props.profile} role={props.members.find((m) => m.isMe)?.role} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
