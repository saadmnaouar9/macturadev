import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { getAuth } from "@/lib/auth";
import { loadDocumentView } from "@/lib/document-view";
import { DocumentPdf } from "@/lib/pdf/document-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KINDS = { invoice: "invoice", quote: "quote", facture: "invoice", devis: "quote" } as const;

/**
 * Cache des PDF déjà générés, indexé par l'empreinte du CONTENU du document (toutes les données qui entrent dans le PDF).
 * Si la facture, l'entreprise ou le client changent d'un seul caractère, l'empreinte change et le PDF est régénéré : aucun risque de PDF périmé.
 * La session et l'appartenance du document à l'entreprise sont vérifiées avant tout accès au cache.
 * Borné (40 entrées ≈ 1,5 Mo) ; les demandes simultanées pour le même contenu partagent une seule génération.
 */
const CACHE_MAX = 40;
const cache = new Map<string, Buffer>();
const inflight = new Map<string, Promise<Buffer>>();

function remember(key: string, buf: Buffer) {
  cache.delete(key);
  cache.set(key, buf);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value as string);
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const t0 = performance.now();
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { kind: rawKind, id } = await params;
  const kind = KINDS[rawKind as keyof typeof KINDS];
  if (!kind) return NextResponse.json({ error: "Type de document inconnu" }, { status: 404 });

  // Le chargement est restreint à l'entreprise de la session (isolation des données)
  const view = await loadDocumentView(kind, auth.company.id, id);
  if (!view) return NextResponse.json({ error: "Document introuvable" }, { status: 404 });
  const t1 = performance.now();

  try {
    const key = createHash("sha1").update(kind).update(JSON.stringify(view.paper)).digest("hex");
    let buffer = cache.get(key);
    let source = "hit";
    if (buffer) {
      remember(key, buffer); // rafraîchit la position (les plus récemment utilisés restent)
    } else {
      let pending = inflight.get(key);
      source = pending ? "shared" : "miss";
      if (!pending) {
        pending = renderToBuffer(<DocumentPdf {...view.paper} />).finally(() => inflight.delete(key));
        inflight.set(key, pending);
      }
      buffer = await pending;
      remember(key, buffer);
    }
    const t2 = performance.now();
    const label = kind === "quote" ? "Devis" : "Facture";
    const filename = `${label}-${view.paper.number ?? "brouillon"}.pdf`.replace(/[^\w.\-]/g, "_");
    const download = req.nextUrl.searchParams.get("download") === "1";
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(buffer.length),
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "Server-Timing": `load;dur=${(t1 - t0).toFixed(1)}, render;dur=${(t2 - t1).toFixed(1)};desc="${source}"`,
      },
    });
  } catch (err) {
    console.error("[pdf]", err);
    return NextResponse.json({ error: "La génération du PDF a échoué." }, { status: 500 });
  }
}
