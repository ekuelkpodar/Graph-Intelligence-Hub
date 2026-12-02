/** Build-time export formats (spec §2.4). Pure string builders. */
import { TYPES, ENTITY_TYPES } from './model';
import type { HubData } from './graph';

const camel = (rel: string) => rel.toLowerCase().replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

export function slimGraph(data: HubData) {
  return {
    nodes: data.entities.map((e) => ({
      id: e.id,
      type: e.type,
      name: e.name,
      summary: e.summary,
      url: data.routes[e.id],
      lifecycle: e.lifecycle,
      verification: e.verification,
    })),
    edges: data.edges.map((e) => ({ source: e.source, target: e.target, type: e.type, ...(e.note ? { note: e.note } : {}) })),
  };
}

export function jsonLd(data: HubData, siteUrl: string, vocab: string) {
  const ctx: Record<string, unknown> = {
    '@vocab': vocab,
    gih: vocab,
    schema: 'https://schema.org/',
    skos: 'http://www.w3.org/2004/02/skos/core#',
    dcat: 'http://www.w3.org/ns/dcat#',
    name: 'schema:name',
    summary: 'schema:description',
    sameAs: { '@id': 'schema:sameAs', '@type': '@id' },
  };
  const outByNode = new Map<string, Record<string, string[]>>();
  for (const e of data.edges) {
    const m = outByNode.get(e.source) ?? {};
    (m[camel(e.type)] ??= []).push(`${siteUrl}${data.routes[e.target]}`);
    outByNode.set(e.source, m);
  }
  for (const rel of new Set(data.edges.map((e) => camel(e.type)))) ctx[rel] = { '@id': `gih:${rel}`, '@type': '@id' };
  return {
    '@context': ctx,
    '@graph': data.entities.map((e) => ({
      '@id': `${siteUrl}${data.routes[e.id]}`,
      '@type': [`gih:${e.type}`, `schema:${TYPES[e.type].schemaOrg}`],
      identifier: e.id,
      name: e.name,
      summary: e.summary,
      lifecycle: e.lifecycle,
      verification: e.verification,
      ...(e.links.wikidata ? { sameAs: `http://www.wikidata.org/entity/${e.links.wikidata}` } : {}),
      ...(outByNode.get(e.id) ?? {}),
    })),
  };
}

const ttlStr = (s: string) =>
  `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r')}"`;

export function turtle(data: HubData, siteUrl: string, vocab: string): string {
  const lines = [
    `@prefix gih: <${vocab}> .`,
    '@prefix schema: <https://schema.org/> .',
    '@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .',
    '@prefix owl: <http://www.w3.org/2002/07/owl#> .',
    '@prefix wd: <http://www.wikidata.org/entity/> .',
    '',
  ];
  for (const t of ENTITY_TYPES)
    lines.push(`gih:${t} a owl:Class ; rdfs:label ${ttlStr(TYPES[t].label)} ; rdfs:subClassOf schema:${TYPES[t].schemaOrg} .`);
  lines.push('');
  const iri = (id: string) => `<${siteUrl}${data.routes[id]}>`;
  for (const e of data.entities) {
    const p = [
      `a gih:${e.type}`,
      `schema:identifier ${ttlStr(e.id)}`,
      `schema:name ${ttlStr(e.name)}`,
      `schema:description ${ttlStr(e.summary.trim())}`,
      `gih:lifecycle ${ttlStr(e.lifecycle)}`,
      `gih:verification ${ttlStr(e.verification)}`,
    ];
    if (e.links.wikidata) p.push(`schema:sameAs wd:${e.links.wikidata}`);
    if (e.links.website) p.push(`schema:url <${e.links.website}>`);
    for (const edge of data.edges.filter((x) => x.source === e.id)) p.push(`gih:${camel(edge.type)} ${iri(edge.target)}`);
    lines.push(`${iri(e.id)}\n  ${p.join(' ;\n  ')} .\n`);
  }
  return lines.join('\n');
}

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function csvByType(data: HubData, siteUrl: string): Record<string, string> {
  const out: Record<string, string> = {};
  const header = ['id', 'name', 'type', 'lifecycle', 'verification', 'summary', 'url', 'website', 'wikidata'];
  for (const t of ENTITY_TYPES) {
    const rows = data.entities.filter((e) => e.type === t);
    if (!rows.length) continue;
    out[TYPES[t].dir] = [
      header.join(','),
      ...rows.map((e) =>
        [e.id, e.name, e.type, e.lifecycle, e.verification, e.summary.trim(), `${siteUrl}${data.routes[e.id]}`, e.links.website, e.links.wikidata]
          .map(csvCell)
          .join(','),
      ),
    ].join('\n');
  }
  return out;
}

export function llmsTxt(data: HubData, siteName: string, siteUrl: string, tagline: string, csvFiles: string[]): string {
  const topics = data.entities.filter((e) => e.type === 'Topic');
  return [
    `# ${siteName}`,
    '',
    `> ${tagline}`,
    '',
    'Every page is an entity and every link is a typed relationship. Records carry sources, a lifecycle label and a verification status; treat `needs_verification` records as unconfirmed.',
    '',
    '## Machine-readable data',
    '',
    `- [Graph JSON (nodes + edges)](${siteUrl}/data/graph.json)`,
    `- [JSON-LD dump](${siteUrl}/data/hub.jsonld)`,
    `- [Turtle dump](${siteUrl}/data/hub.ttl)`,
    ...csvFiles.map((f) => `- [${f} CSV](${siteUrl}/data/${f}.csv)`),
    `- Read-only JSON API: ${siteUrl}/api/v1/entities, /api/v1/entities/{id}, /api/v1/neighbors/{id}, /api/v1/search?q=, /api/v1/path?from=&to=`,
    '',
    '## Topics',
    '',
    ...topics.map((t) => `- [${t.name}](${siteUrl}${data.routes[t.id]}): ${t.summary.trim()}`),
    '',
    '## About',
    '',
    `- [Methodology: sourcing, verification and lifecycle labels](${siteUrl}/methodology)`,
    '',
  ].join('\n');
}
