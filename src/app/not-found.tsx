import { LogoMark } from "@/components/brand";
import { isDemoMode } from "@/lib/demo/mode";
import { NotFoundActions } from "./not-found-actions";

export default function NotFound() {
  const demo = isDemoMode();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-6 text-center">
      <LogoMark className="h-10 w-10" />
      <p className="mt-8 font-mono text-sm font-medium text-brand-700">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Page introuvable</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">Ce document n&apos;existe pas ou n&apos;appartient pas à votre espace.</p>
      {demo && (
        <p className="mt-3 max-w-sm text-sm text-muted">
          Vous êtes en mode démonstration : les données d&apos;exemple sont recréées après une mise à jour ou une période d&apos;inactivité, et les anciens liens vers un document ne fonctionnent plus. Rouvrez-le depuis la liste.
        </p>
      )}
      <NotFoundActions />
    </div>
  );
}
