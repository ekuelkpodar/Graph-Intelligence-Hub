import { describe, expect, it } from 'vitest';
import { buildGraph, Hub, parseRecords } from '../src/lib/graph';
import { csvByType, jsonLd, turtle } from '../src/lib/exports';

const src = [{ url: 'https://example.org/' }];
const rec = (o: Record<string, unknown>) => ({ file: `content/__fixtures__/${o.id}.yaml`, data: { summary: 'x', sources: src, ...o } });

function build(records: Record<string, unknown>[]) {
  const parsed = parseRecords(records.map(rec));
  const built = buildGraph(parsed.entities);
  return { ...built, errors: [...parsed.errors, ...built.errors] };
}

const topics = [
  { id: 'graph-databases', type: 'Topic', name: 'DBs', attributes: { kind: 'pillar', order: 1 } },
  { id: 'standards', type: 'Topic', name: 'Std', attributes: { kind: 'layer', order: 2 } },
];
const db = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  type: 'GraphDatabase',
  name: id,
  attributes: { license: 'MIT', license_type: 'open-source', deployment: ['server'] },
  ...extra,
});

describe('schema validation', () => {
  it('requires at least one source', () => {
    const r = parseRecords([{ file: 'content/__fixtures__/a.yaml', data: { id: 'a', type: 'Concept', name: 'A', summary: 'x', sources: [] } }]);
    expect(r.errors.join()).toMatch(/at least one source/);
  });

  it('rejects summaries over 40 words', () => {
    const r = build([{ id: 'a', type: 'Concept', name: 'A', summary: Array(41).fill('w').join(' ') }]);
    expect(r.errors.join()).toMatch(/40 words/);
  });

  it('rejects unknown attribute keys for typed entities', () => {
    const r = build([...topics, db('x', { attributes: { license: 'MIT', license_type: 'open-source', deployment: ['server'], colour: 'red' } })]);
    expect(r.errors.join()).toMatch(/colour/);
  });

  it('requires accessed dates and last_verified for verified records', () => {
    const r = build([{ id: 'a', type: 'Concept', name: 'A', verification: 'verified' }]);
    expect(r.errors.join()).toMatch(/last_verified/);
    expect(r.errors.join()).toMatch(/accessed/);
  });

  it('enforces file name = id and folder = type', () => {
    const r = parseRecords([{ file: 'content/datasets/wrong.yaml', data: { id: 'a', type: 'Concept', name: 'A', summary: 'x', sources: src } }]);
    expect(r.errors.join('\n')).toMatch(/content\/concepts/);
    expect(r.errors.join('\n')).toMatch(/file name must equal id/);
  });
});

describe('referential integrity', () => {
  it('fails when a relation targets a missing id', () => {
    const r = build([...topics, db('x', { relations: [{ type: 'SUPPORTS_QUERY', target: 'nope' }] })]);
    expect(r.errors).toContain('x: SUPPORTS_QUERY targets missing id "nope"');
  });

  it('fails on domain/range violations', () => {
    const r = build([...topics, db('x'), db('y', { relations: [{ type: 'SUPPORTS_QUERY', target: 'x' }] })]);
    expect(r.errors.join()).toMatch(/SUPPORTS_QUERY cannot target GraphDatabase/);
  });

  it('fails on duplicate ids', () => {
    const r = build([...topics, db('x'), db('x')]);
    expect(r.errors).toContain('duplicate id "x"');
  });

  it('derives BELONGS_TO edges from type defaults and topics', () => {
    const r = build([...topics, db('x', { topics: ['standards'] })]);
    expect(r.errors).toEqual([]);
    const belongs = r.edges.filter((e) => e.source === 'x' && e.type === 'BELONGS_TO').map((e) => e.target);
    expect(belongs.sort()).toEqual(['graph-databases', 'standards']);
  });

  it('computes routes, including cloud services under their provider', () => {
    const r = build([
      ...topics,
      { id: 'clouds', type: 'Topic', name: 'Clouds', attributes: { kind: 'pillar', order: 0 } },
      { id: 'aws', type: 'CloudProvider', name: 'AWS', attributes: { category: 'hyperscaler' }, relations: [{ type: 'PROVIDES', target: 'svc' }] },
      { id: 'svc', type: 'CloudService', name: 'Svc' },
    ]);
    expect(r.errors).toEqual([]);
    expect(r.routes.svc).toBe('/clouds/aws/svc');
    expect(r.routes['graph-databases']).toBe('/graph-databases');
  });
});

describe('exports', () => {
  const r = build([...topics, db('x', { links: { wikidata: 'Q1' } })]);
  it('escapes Turtle literals and links Wikidata', () => {
    const r2 = build([...topics, db('q', { summary: 'He said "hi"\\ok' })]);
    const ttl = turtle(r2, 'https://h.test', 'https://h.test/vocab#');
    expect(ttl).toContain('schema:description "He said \\"hi\\"\\\\ok"');
    expect(turtle(r, 'https://h.test', 'https://h.test/vocab#')).toContain('schema:sameAs wd:Q1');
  });
  it('emits JSON-LD with typed edges', () => {
    const doc = jsonLd(r, 'https://h.test', 'https://h.test/vocab#') as { '@graph': Record<string, unknown>[] };
    const node = doc['@graph'].find((n) => n.identifier === 'x')!;
    expect(node.belongsTo).toEqual(['https://h.test/graph-databases']);
  });
  it('writes one CSV per type', () => {
    expect(Object.keys(csvByType(r, 'https://h.test')).sort()).toEqual(['graph-databases', 'topics']);
  });
});

describe('Hub index', () => {
  it('finds shortest undirected paths', () => {
    const r = build([...topics, db('a'), db('b', { relations: [{ type: 'ALTERNATIVE_TO', target: 'a' }] })]);
    const hub = new Hub(r);
    expect(hub.path('a', 'b')).toEqual(['a', 'b']);
    expect(hub.path('a', 'standards')).toBeNull();
  });
});
