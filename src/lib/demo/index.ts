import { PrismaClient } from "@prisma/client";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { DEMO_SCHEMA_SQL } from "./schema-sql";
import { seedDemo } from "../../../prisma/seed";

/**
 * Mode Démo : base PostgreSQL embarquée (PGlite, WebAssembly) créée et remplie au premier accès.
 * Aucune base externe ni DATABASE_URL requise. Les données vivent en mémoire dans l'instance serveur :
 * les modifications sont conservées tant que l'instance reste active, puis le jeu de démonstration est recréé à l'identique.
 */
import { isDemoMode } from "./mode";
export { isDemoMode };
export const DEMO_EMAIL = "demo@mactura.ma";
export const DEMO_PASSWORD = "Demo1234";

/**
 * Identifiants stables pour le jeu de démonstration : « demo_<modèle>_<n> », attribués dans l'ordre (le jeu est déterministe).
 * Sans cela chaque recréation de la base (redéploiement, instance recyclée) génère de nouveaux cuid aléatoires et tous les liens
 * déjà ouverts ou enregistrés (/factures/…, /clients/…) renvoient une 404. N'est utilisé que pour remplir la base de démonstration.
 */
function withStableIds(base: PrismaClient): PrismaClient {
  const counters: Record<string, number> = {};
  const next = (model: string) => `demo_${model.toLowerCase()}_${(counters[model] = (counters[model] ?? 0) + 1)}`;
  const give = (model: string, row: unknown) => {
    const r = row as { id?: unknown } | null;
    if (r && typeof r === "object" && r.id === undefined) r.id = next(model);
  };
  return base.$extends({
    query: {
      $allModels: {
        async create({ model, args, query }) {
          give(model, args.data);
          return query(args);
        },
        async createMany({ model, args, query }) {
          for (const row of Array.isArray(args.data) ? args.data : [args.data]) give(model, row);
          return query(args);
        },
      },
    },
  }) as unknown as PrismaClient;
}

export function createDemoClient(): PrismaClient {
  const pg = new PGlite();
  const logQueries = process.env.LOG_QUERIES === "1"; // diagnostic de performance (désactivé par défaut) : une ligne par requête SQL avec sa durée
  const base = new PrismaClient({ adapter: new PrismaPGlite(pg) as never, log: logQueries ? [{ emit: "event", level: "query" }, "error"] : ["error"] });
  if (logQueries) {
    (base as unknown as { $on: (e: string, cb: (q: { duration: number; query: string }) => void) => void }).$on("query", (q) =>
      console.log(`[sql] ${String(q.duration).padStart(4)}ms ${q.query.replace(/\s+/g, " ").slice(0, 110)}`),
    );
  }

  const ready = (async () => {
    const t0 = Date.now();
    await pg.waitReady;
    const t1 = Date.now();
    await pg.exec(DEMO_SCHEMA_SQL);
    const t2 = Date.now();
    await seedDemo(withStableIds(base), { quiet: true, cheapHash: true });
    console.log(`[demo] base prête : moteur ${t1 - t0} ms · schéma ${t2 - t1} ms · données ${Date.now() - t2} ms`);
  })();
  ready.catch((e) => console.error("[demo] initialisation impossible", e));

  // Toute requête attend la fin de l'initialisation (schéma + données) avant de s'exécuter
  const extended = base.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          await ready;
          return query(args);
        },
      },
      async $queryRaw({ args, query }) {
        await ready;
        return query(args);
      },
      async $executeRaw({ args, query }) {
        await ready;
        return query(args);
      },
    },
  });

  return new Proxy(extended, {
    get(target, prop, receiver) {
      if (prop === "$transaction") {
        return async (...a: unknown[]) => {
          await ready;
          return (target.$transaction as (...x: unknown[]) => unknown)(...a);
        };
      }
      return Reflect.get(target, prop, receiver);
    },
  }) as unknown as PrismaClient;
}
