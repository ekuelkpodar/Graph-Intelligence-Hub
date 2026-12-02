/**
 * Competency questions (spec §2.5) as acceptance tests over the real content.
 * They assert stable, well-known facts in the seed data rather than exact result sets,
 * so adding content does not break them, but removing key facts does.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildGraph, Hub, parseRecords } from '../src/lib/graph';
import { cq1, cq2, cq3, cq4, cq5, cq6, cq7 } from '../src/lib/queries';

let hub: Hub;

beforeAll(() => {
  const root = join(import.meta.dirname, '..');
  const walk = (d: string): string[] =>
    readdirSync(d, { withFileTypes: true }).flatMap((x) =>
      x.isDirectory() ? walk(join(d, x.name)) : x.name.endsWith('.yaml') ? [join(d, x.name)] : [],
    );
  const raw = walk(join(root, 'content')).map((f) => ({ file: relative(root, f), data: parse(readFileSync(f, 'utf8')) }));
  const parsed = parseRecords(raw);
  const built = buildGraph(parsed.entities);
  expect([...parsed.errors, ...built.errors]).toEqual([]);
  hub = new Hub(built);
});

describe('competency questions', () => {
  it('CQ1: open-source RDF + SPARQL + reasoning DBs deployable on AWS', () => {
    const dbs = cq1(hub).rows.map((r) => r.db);
    expect(dbs).toContain('apache-jena-fuseki');
    expect(dbs).not.toContain('graphdb'); // not open-source
    expect(dbs).not.toContain('qlever'); // no reasoning
    expect(dbs).not.toContain('neo4j'); // no RDF model
  });

  it('CQ2: drug repurposing algorithms, researchers and datasets', () => {
    const [row] = cq2(hub).rows;
    expect(row.algorithms).toEqual(expect.arrayContaining(['personalized-pagerank', 'node2vec']));
    expect(row.datasets).toEqual(expect.arrayContaining(['hetionet', 'primekg', 'drkg']));
    expect(row.researchers).toEqual(expect.arrayContaining(['marinka-zitnik', 'daniel-himmelstein', 'jure-leskovec']));
  });

  it('CQ3: industrial ontology architectures on Azure', () => {
    const rows = cq3(hub).rows;
    expect(rows.map((r) => r.architecture)).toContain('ra-digital-twin-azure');
    expect(rows[0].ontologies).toContain('realestatecore');
  });

  it('CQ4: databases conforming (even partially) to ISO GQL', () => {
    const dbs = cq4(hub).rows.map((r) => r.db);
    expect(dbs).toEqual(expect.arrayContaining(['spanner-graph', 'neo4j']));
    expect(dbs).not.toContain('graphdb');
  });

  it('CQ5: prerequisites of GraphSAGE in learnable order', () => {
    const order = cq5(hub).rows.map((r) => r.concept);
    expect(order).toEqual(expect.arrayContaining(['graph', 'adjacency-matrix', 'message-passing', 'gcn', 'node-embedding']));
    expect(order.indexOf('adjacency-matrix')).toBeLessThan(order.indexOf('message-passing'));
    expect(order.indexOf('message-passing')).toBeLessThan(order.indexOf('gcn'));
    expect(order).not.toContain('graphsage');
  });

  it('CQ6: archived tools and their successors', () => {
    const rows = Object.fromEntries(cq6(hub).rows.map((r) => [r.entity, r.successors]));
    expect(rows.kuzu).toContain('ladybugdb');
    expect(rows.redisgraph).toContain('falkordb');
    expect(rows.freebase).toContain('wikidata');
  });

  it('CQ7: GraphRAG patterns with OSS implementation and cloud architecture', () => {
    const patterns = cq7(hub).rows.map((r) => r.pattern);
    expect(patterns).toEqual(expect.arrayContaining(['graphrag-global-local', 'hybrid-vector-graph-retrieval']));
    expect(patterns).not.toContain('kag');
  });
});
