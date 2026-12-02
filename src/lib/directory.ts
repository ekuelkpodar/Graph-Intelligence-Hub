/** Flattened graph-database rows for the directory, compare view and capability matrix. */
import type { Hub } from './graph';
import { attrs } from './model';

export interface DbRow {
  id: string;
  name: string;
  summary: string;
  url: string;
  lifecycle: string;
  verification: string;
  license: string;
  license_type: string;
  models: string[];
  languages: string[];
  deployment: string[];
  clouds: string[];
  reasoning: string;
  vector_search: string;
  full_text: string;
  acid: string;
  horizontal_scaling: string;
  mcp_server: string;
  gql: string | null;
  sql_pgq: string | null;
  maintainer: string | null;
  successors: string[];
}

export function dbRows(hub: Hub): DbRow[] {
  const name = (id: string) => hub.get(id).name;
  return hub.ofType('GraphDatabase').map((db) => {
    const a = attrs(db);
    const conform = (std: string) => {
      const e = hub.out(db.id, 'CONFORMS_TO').find((x) => x.target === std);
      return e ? (e.note ?? 'yes') : null;
    };
    return {
      id: db.id,
      name: db.name,
      summary: db.summary,
      url: hub.route(db.id),
      lifecycle: db.lifecycle,
      verification: db.verification,
      license: a.license,
      license_type: a.license_type,
      models: hub.targets(db.id, 'SUPPORTS_MODEL').map((m) => m.name),
      languages: hub.targets(db.id, 'SUPPORTS_QUERY').map((q) => q.name),
      deployment: a.deployment,
      clouds: (a.cloud_availability as string[]).map(name),
      reasoning: a.reasoning,
      vector_search: a.vector_search,
      full_text: a.full_text,
      acid: a.acid,
      horizontal_scaling: a.horizontal_scaling,
      mcp_server: a.mcp_server,
      gql: conform('iso-gql'),
      sql_pgq: conform('sql-pgq'),
      maintainer: hub.targets(db.id, 'MAINTAINED_BY')[0]?.name ?? null,
      successors: [...hub.targets(db.id, 'SUCCEEDED_BY'), ...hub.sources(db.id, 'FORK_OF')].map((s) => s.name),
    };
  });
}
