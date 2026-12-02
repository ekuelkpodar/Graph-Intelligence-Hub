/**
 * Competency questions (spec §2.5) as typed queries over the build-time graph.
 * Each returns rows plus the rule used, so the UI can show *why* a result matched.
 */
import { attrs, type Entity } from './model';
import type { Hub } from './graph';

export interface Answer<Row> {
  id: string;
  question: string;
  rule: string;
  rows: Row[];
}

const ids = (xs: Entity[]) => xs.map((x) => x.id);

/** CQ1: open-source DBs with RDF + SPARQL + reasoning, deployable on AWS. */
export function cq1(hub: Hub): Answer<{ db: string; aws: 'managed/marketplace' | 'self-hosted'; reasoning: string }> {
  const rows = hub
    .ofType('GraphDatabase')
    .filter((db) => db.lifecycle !== 'archived')
    .flatMap((db) => {
      const a = attrs(db);
      const models = ids(hub.targets(db.id, 'SUPPORTS_MODEL'));
      const langs = ids(hub.targets(db.id, 'SUPPORTS_QUERY'));
      if (a.license_type !== 'open-source') return [];
      if (!models.includes('rdf')) return [];
      if (!langs.some((l) => l.startsWith('sparql'))) return [];
      if (!['yes', 'partial'].includes(a.reasoning)) return [];
      const onAws = (a.cloud_availability as string[]).includes('aws');
      const selfHost = (a.deployment as string[]).some((d) => d === 'server' || d === 'distributed');
      if (!onAws && !selfHost) return [];
      return [{ db: db.id, aws: onAws ? ('managed/marketplace' as const) : ('self-hosted' as const), reasoning: a.reasoning }];
    });
  return {
    id: 'cq1',
    question: 'Which open-source databases support RDF, SPARQL and reasoning and can be deployed on AWS?',
    rule: 'license_type = open-source ∧ SUPPORTS_MODEL rdf ∧ SUPPORTS_QUERY sparql* ∧ reasoning ∈ {yes, partial} ∧ (cloud_availability ∋ aws ∨ self-hostable server). Archived products excluded.',
    rows,
  };
}

/** CQ2: algorithms, researchers and datasets for drug repurposing. */
export function cq2(hub: Hub, useCase = 'drug-repurposing') {
  const applied = hub.sources(useCase, 'APPLIED_TO');
  const algorithms = applied.filter((e) => e.type === 'Algorithm');
  const datasets = applied.filter((e) => e.type === 'Dataset' || e.type === 'Ontology');
  const papers = new Set<string>([
    ...applied.filter((e) => e.type === 'Paper').map((p) => p.id),
    ...algorithms.flatMap((a) => ids(hub.targets(a.id, 'INTRODUCED_BY'))),
    ...datasets.flatMap((d) => ids(hub.targets(d.id, 'INTRODUCED_BY'))),
  ]);
  const researchers = new Set<string>();
  for (const p of papers) for (const r of hub.sources(p, 'AUTHORED')) researchers.add(r.id);
  return {
    id: 'cq2',
    question: 'Which algorithms are used in drug repurposing, who researches them, and what datasets exist?',
    rule: 'X APPLIED_TO drug-repurposing; researchers = AUTHORED papers that introduce those algorithms/datasets or are applied to the use case.',
    rows: [{ algorithms: ids(algorithms), datasets: ids(datasets), papers: [...papers], researchers: [...researchers] }],
  };
}

/** CQ3: reference architectures for industrial ontologies on Azure. */
export function cq3(hub: Hub, provider = 'azure') {
  const rows = hub.ofType('ReferenceArchitecture').flatMap((ra) => {
    if (attrs(ra).provider !== provider) return [];
    const ontologies = hub.targets(ra.id, 'USES_ONTOLOGY').filter((o) =>
      hub.targets(o.id, 'DESCRIBES').some((ind) => ind.type === 'Industry' && attrs(ind).sector === 'industrial'),
    );
    return ontologies.length ? [{ architecture: ra.id, ontologies: ids(ontologies) }] : [];
  });
  return {
    id: 'cq3',
    question: 'What architectures support industrial ontologies on Azure?',
    rule: 'ReferenceArchitecture.provider = azure ∧ USES_ONTOLOGY o ∧ o DESCRIBES an Industry with sector = industrial.',
    rows,
  };
}

/** CQ4: databases conforming (even partially) to ISO GQL. */
export function cq4(hub: Hub) {
  const rows = hub.in('iso-gql', 'CONFORMS_TO').map((e) => ({ db: e.source, note: e.note ?? '' }));
  rows.sort((a, b) => a.db.localeCompare(b.db));
  return {
    id: 'cq4',
    question: 'Which databases conform (even partially) to ISO GQL?',
    rule: 'X CONFORMS_TO iso-gql (the edge note records the extent of conformance).',
    rows,
  };
}

/** CQ5: transitive prerequisites, in a valid learning order (topological). */
export function cq5(hub: Hub, target = 'graphsage') {
  const order: string[] = [];
  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (id: string) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'visiting') throw new Error(`prerequisite cycle at ${id}`);
    state.set(id, 'visiting');
    for (const p of hub.sources(id, 'PREREQUISITE_OF')) visit(p.id);
    state.set(id, 'done');
    if (id !== target) order.push(id);
  };
  visit(target);
  return {
    id: 'cq5',
    question: `What must I learn before ${hub.get(target).name}?`,
    rule: `All X with a PREREQUISITE_OF path to ${target}, in topological (learnable) order.`,
    rows: order.map((id) => ({ concept: id })),
  };
}

/** CQ6: archived/deprecated tools and their successors. */
export function cq6(hub: Hub) {
  const rows = hub.entities
    .filter((e) => e.lifecycle === 'archived' || e.lifecycle === 'deprecated')
    .map((e) => ({
      entity: e.id,
      lifecycle: e.lifecycle,
      successors: [...ids(hub.targets(e.id, 'SUCCEEDED_BY')), ...ids(hub.sources(e.id, 'FORK_OF'))],
    }))
    .sort((a, b) => a.entity.localeCompare(b.entity));
  return {
    id: 'cq6',
    question: 'Which tools are archived, and what are their successors?',
    rule: 'lifecycle ∈ {archived, deprecated}; successors = SUCCEEDED_BY targets ∪ entities that are a FORK_OF it.',
    rows,
  };
}

/** CQ7: GraphRAG patterns with an open-source implementation AND a cloud reference architecture. */
export function cq7(hub: Hub) {
  const rows = hub.ofType('Pattern').flatMap((p) => {
    if (attrs(p).category !== 'graphrag') return [];
    const implementers = hub.sources(p.id, 'IMPLEMENTS');
    const oss = implementers.filter(
      (x) => (x.type === 'Library' || x.type === 'GraphDatabase') && attrs(x).license_type === 'open-source',
    );
    const archs = implementers.filter((x) => x.type === 'ReferenceArchitecture');
    return oss.length && archs.length ? [{ pattern: p.id, implementations: ids(oss), architectures: ids(archs) }] : [];
  });
  return {
    id: 'cq7',
    question: 'Which GraphRAG patterns have an open-source implementation and a cloud reference architecture?',
    rule: 'Pattern.category = graphrag ∧ ∃ open-source Library IMPLEMENTS it ∧ ∃ ReferenceArchitecture IMPLEMENTS it.',
    rows,
  };
}

export function allCompetencyQuestions(hub: Hub) {
  return [cq1(hub), cq2(hub), cq3(hub), cq4(hub), cq5(hub), cq6(hub), cq7(hub)];
}
