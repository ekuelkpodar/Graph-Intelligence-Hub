/**
 * The 10-lens (360°) view of a topic (spec §0.1).
 * Direct members of a topic are placed in the lens of their type; then the graph is
 * walked one hop out from members so that, e.g., the standards a topic's databases
 * conform to appear under "Standards" and the companies maintaining them under "Ecosystem".
 */
import { LENSES, TYPES, type Entity, type LensKey, type RelationType } from './model';
import type { Hub } from './graph';

const EXPAND: RelationType[] = [
  'SUPPORTS_QUERY', 'CONFORMS_TO', 'IMPLEMENTS', 'MAINTAINED_BY', 'APPLIED_TO', 'ENABLES', 'PART_OF',
  'INTRODUCED_BY', 'USES_ONTOLOGY', 'BENCHMARKED_ON', 'PUBLISHED_BY', 'SUPPORTS_MODEL',
];

export interface LensItem {
  entity: Entity;
  /** null for direct members; otherwise the relation it was reached through. */
  via: RelationType | null;
}

export interface LensView {
  key: LensKey;
  label: string;
  question: string;
  note?: string;
  notApplicable: boolean;
  items: LensItem[];
  complete: boolean;
}

export function lensView(hub: Hub, topicId: string): LensView[] {
  const topic = hub.get(topicId);
  const buckets = new Map<LensKey, Map<string, LensItem>>(LENSES.map((l) => [l.key, new Map()]));
  const add = (e: Entity, via: RelationType | null) => {
    if (e.type === 'Topic' || e.id === topicId) return;
    const b = buckets.get(TYPES[e.type].lens)!;
    if (!b.has(e.id) || via === null) b.set(e.id, { entity: e, via });
  };

  const members = hub.topicMembers(topicId);
  for (const m of members) add(m, null);
  for (const m of members) {
    for (const edge of hub.out(m.id)) if (EXPAND.includes(edge.type)) add(hub.get(edge.target), edge.type);
    if (m.type === 'Paper') for (const r of hub.sources(m.id, 'AUTHORED')) add(r, 'AUTHORED');
  }
  // Ontologies that describe the topic count as data for it.
  for (const o of hub.sources(topicId, 'DESCRIBES')) add(o, 'DESCRIBES');

  return LENSES.map((l) => {
    const note = topic.lenses[l.key];
    const items = [...buckets.get(l.key)!.values()].sort(
      (a, b) => Number(a.via !== null) - Number(b.via !== null) || sortKey(a.entity).localeCompare(sortKey(b.entity)),
    );
    const notApplicable = note?.trim() === 'not_applicable';
    return {
      key: l.key,
      label: l.label,
      question: l.question,
      note: notApplicable ? undefined : note,
      notApplicable,
      items,
      complete: items.length > 0 || !!note,
    };
  });
}

function sortKey(e: Entity): string {
  if (e.type === 'TimelineEvent') return String(e.attributes.date ?? '');
  if (e.type === 'Paper') return String(e.attributes.year ?? '');
  return e.name;
}
