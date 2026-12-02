/**
 * The hub ontology (spec §2): entity types, relation types, lenses, routes and Zod schemas.
 * Everything that knows about "kinds of things" lives here, so pages and the graph build share it.
 */
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Entity types
// ---------------------------------------------------------------------------

export const ENTITY_TYPES = [
  'Topic', 'Concept', 'CloudProvider', 'CloudService', 'GraphDatabase', 'GraphModel', 'QueryLanguage',
  'Standard', 'StandardsBody', 'Ontology', 'OntologyTool', 'Dataset', 'Benchmark', 'Algorithm',
  'AlgorithmFamily', 'Library', 'VisualizationTool', 'Pattern', 'ReferenceArchitecture', 'Researcher',
  'Institution', 'Lab', 'Paper', 'Book', 'Course', 'Conference', 'Community', 'Company', 'Industry',
  'UseCase', 'ProjectIdea', 'LearningPath', 'TimelineEvent', 'Repository', 'Job',
] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const LENSES = [
  { key: 'concepts', label: 'Concepts', question: 'What is it?' },
  { key: 'history', label: 'History & people', question: 'Where did it come from?' },
  { key: 'standards', label: 'Standards', question: 'Which specs govern it?' },
  { key: 'tools', label: 'Tools & products', question: 'What can I use?' },
  { key: 'data', label: 'Data', question: 'Which datasets, ontologies and benchmarks exist?' },
  { key: 'methods', label: 'Methods & algorithms', question: 'How is it done?' },
  { key: 'applications', label: 'Applications', question: 'Where is it used?' },
  { key: 'learn', label: 'Learn', question: 'In what order should I learn it?' },
  { key: 'ecosystem', label: 'Ecosystem', question: 'Who builds and buys it?' },
  { key: 'frontier', label: 'Frontier', question: 'What is unsolved or emerging?' },
] as const;
export type LensKey = (typeof LENSES)[number]['key'];
export const LENS_KEYS = LENSES.map((l) => l.key) as [LensKey, ...LensKey[]];

interface TypeInfo {
  label: string;
  plural: string;
  /** Folder under content/. */
  dir: string;
  /** Base path for entity pages; `null` = special-cased in routeFor. */
  base: string | null;
  lens: LensKey;
  /** Topics an entity of this type belongs to unless it says otherwise. */
  defaultTopics: string[];
  /** schema.org type for JSON-LD. */
  schemaOrg: string;
}

export const TYPES: Record<EntityType, TypeInfo> = {
  Topic: { label: 'Topic', plural: 'Topics', dir: 'topics', base: '', lens: 'concepts', defaultTopics: [], schemaOrg: 'DefinedTerm' },
  Concept: { label: 'Concept', plural: 'Concepts', dir: 'concepts', base: '/concepts', lens: 'concepts', defaultTopics: [], schemaOrg: 'DefinedTerm' },
  GraphModel: { label: 'Graph model', plural: 'Graph models', dir: 'graph-models', base: '/concepts', lens: 'concepts', defaultTopics: ['graph-databases'], schemaOrg: 'DefinedTerm' },
  CloudProvider: { label: 'Cloud provider', plural: 'Cloud providers', dir: 'cloud-providers', base: '/clouds', lens: 'ecosystem', defaultTopics: ['clouds'], schemaOrg: 'Organization' },
  CloudService: { label: 'Cloud service', plural: 'Cloud services', dir: 'cloud-services', base: null, lens: 'tools', defaultTopics: ['clouds'], schemaOrg: 'WebAPI' },
  GraphDatabase: { label: 'Graph database', plural: 'Graph databases', dir: 'graph-databases', base: '/graph-databases', lens: 'tools', defaultTopics: ['graph-databases'], schemaOrg: 'SoftwareApplication' },
  QueryLanguage: { label: 'Query language', plural: 'Query languages', dir: 'query-languages', base: '/standards', lens: 'standards', defaultTopics: ['standards'], schemaOrg: 'ComputerLanguage' },
  Standard: { label: 'Standard', plural: 'Standards', dir: 'standards', base: '/standards', lens: 'standards', defaultTopics: ['standards'], schemaOrg: 'CreativeWork' },
  StandardsBody: { label: 'Standards body', plural: 'Standards bodies', dir: 'standards-bodies', base: '/standards/bodies', lens: 'ecosystem', defaultTopics: ['standards'], schemaOrg: 'Organization' },
  Ontology: { label: 'Ontology', plural: 'Ontologies', dir: 'ontologies', base: '/ontologies/registry', lens: 'data', defaultTopics: ['ontologies'], schemaOrg: 'Dataset' },
  OntologyTool: { label: 'Ontology tool', plural: 'Ontology tools', dir: 'ontology-tools', base: '/ontologies/tools', lens: 'tools', defaultTopics: ['ontologies'], schemaOrg: 'SoftwareApplication' },
  Dataset: { label: 'Dataset', plural: 'Datasets', dir: 'datasets', base: '/datasets', lens: 'data', defaultTopics: ['knowledge-graphs'], schemaOrg: 'Dataset' },
  Benchmark: { label: 'Benchmark', plural: 'Benchmarks', dir: 'benchmarks', base: '/benchmarks', lens: 'data', defaultTopics: ['benchmarks'], schemaOrg: 'Dataset' },
  Algorithm: { label: 'Algorithm', plural: 'Algorithms', dir: 'algorithms', base: '/algorithms', lens: 'methods', defaultTopics: ['network-science'], schemaOrg: 'DefinedTerm' },
  AlgorithmFamily: { label: 'Algorithm family', plural: 'Algorithm families', dir: 'algorithm-families', base: '/algorithms/families', lens: 'methods', defaultTopics: ['network-science'], schemaOrg: 'DefinedTermSet' },
  Library: { label: 'Library / framework', plural: 'Libraries & frameworks', dir: 'libraries', base: '/tools', lens: 'tools', defaultTopics: [], schemaOrg: 'SoftwareSourceCode' },
  VisualizationTool: { label: 'Visualization tool', plural: 'Visualization tools', dir: 'visualization-tools', base: '/visualization', lens: 'tools', defaultTopics: ['visualization'], schemaOrg: 'SoftwareApplication' },
  Pattern: { label: 'Pattern', plural: 'Patterns', dir: 'patterns', base: '/patterns', lens: 'methods', defaultTopics: [], schemaOrg: 'DefinedTerm' },
  ReferenceArchitecture: { label: 'Reference architecture', plural: 'Reference architectures', dir: 'reference-architectures', base: '/architectures', lens: 'methods', defaultTopics: ['clouds'], schemaOrg: 'TechArticle' },
  Researcher: { label: 'Researcher', plural: 'Researchers', dir: 'researchers', base: '/researchers', lens: 'history', defaultTopics: [], schemaOrg: 'Person' },
  Institution: { label: 'Institution', plural: 'Institutions', dir: 'institutions', base: '/institutions', lens: 'ecosystem', defaultTopics: [], schemaOrg: 'Organization' },
  Lab: { label: 'Lab', plural: 'Labs', dir: 'labs', base: '/labs', lens: 'ecosystem', defaultTopics: [], schemaOrg: 'CreativeWork' },
  Paper: { label: 'Paper', plural: 'Papers', dir: 'papers', base: '/papers', lens: 'history', defaultTopics: [], schemaOrg: 'ScholarlyArticle' },
  Book: { label: 'Book', plural: 'Books', dir: 'books', base: '/books', lens: 'learn', defaultTopics: [], schemaOrg: 'Book' },
  Course: { label: 'Course', plural: 'Courses', dir: 'courses', base: '/courses', lens: 'learn', defaultTopics: [], schemaOrg: 'Course' },
  Conference: { label: 'Conference', plural: 'Conferences', dir: 'conferences', base: '/conferences', lens: 'ecosystem', defaultTopics: [], schemaOrg: 'EventSeries' },
  Community: { label: 'Community', plural: 'Communities', dir: 'communities', base: '/community', lens: 'ecosystem', defaultTopics: [], schemaOrg: 'Organization' },
  Company: { label: 'Company', plural: 'Companies', dir: 'companies', base: '/companies', lens: 'ecosystem', defaultTopics: [], schemaOrg: 'Organization' },
  Industry: { label: 'Industry', plural: 'Industries', dir: 'industries', base: '/industries', lens: 'applications', defaultTopics: [], schemaOrg: 'DefinedTerm' },
  UseCase: { label: 'Use case', plural: 'Use cases', dir: 'use-cases', base: '/use-cases', lens: 'applications', defaultTopics: [], schemaOrg: 'DefinedTerm' },
  ProjectIdea: { label: 'Project idea', plural: 'Project ideas', dir: 'project-ideas', base: '/projects', lens: 'applications', defaultTopics: [], schemaOrg: 'CreativeWork' },
  LearningPath: { label: 'Learning path', plural: 'Learning paths', dir: 'learning-paths', base: '/learn', lens: 'learn', defaultTopics: [], schemaOrg: 'LearningResource' },
  TimelineEvent: { label: 'Timeline event', plural: 'Timeline events', dir: 'timeline', base: '/timeline', lens: 'history', defaultTopics: [], schemaOrg: 'Event' },
  Repository: { label: 'Repository', plural: 'Repositories', dir: 'repositories', base: '/repositories', lens: 'tools', defaultTopics: [], schemaOrg: 'SoftwareSourceCode' },
  Job: { label: 'Job', plural: 'Jobs', dir: 'jobs', base: '/jobs', lens: 'ecosystem', defaultTopics: [], schemaOrg: 'JobPosting' },
};

/** Colour keys from the hub diagram (spec §4 styling). */
export const PILLAR_COLORS: Record<string, string> = {
  clouds: 'cloud',
  'graph-databases': 'db',
  'knowledge-graphs': 'kg',
  'network-science': 'ns',
  'graph-ai': 'ai',
  ontologies: 'onto',
};

// ---------------------------------------------------------------------------
// Relations
// ---------------------------------------------------------------------------

export const RELATION_TYPES = [
  'PROVIDES', 'SUPPORTS_MODEL', 'SUPPORTS_QUERY', 'IMPLEMENTS', 'CONFORMS_TO', 'BELONGS_TO', 'PREREQUISITE_OF',
  'INTRODUCED_BY', 'AUTHORED', 'AFFILIATED_WITH', 'PUBLISHED_BY', 'DESCRIBES', 'USES_ONTOLOGY', 'DERIVED_FROM',
  'BENCHMARKED_ON', 'APPLIED_TO', 'ENABLES', 'MAINTAINED_BY', 'SUCCEEDED_BY', 'FORK_OF', 'ALTERNATIVE_TO',
  'INTEGRATES_WITH', 'TEACHES', 'PART_OF', 'RELATED_TO',
] as const;
export type RelationType = (typeof RELATION_TYPES)[number];

type Sig = { from: EntityType[] | '*'; to: EntityType[] | '*'; label: string; inverse: string };
const SOFTWARE: EntityType[] = ['GraphDatabase', 'Library', 'OntologyTool', 'VisualizationTool', 'CloudService'];
const ORGS: EntityType[] = ['Company', 'Institution', 'Community', 'StandardsBody', 'Lab', 'CloudProvider'];

/** Domain/range signatures. The build fails when an edge breaks them. */
export const RELATIONS: Record<RelationType, Sig> = {
  PROVIDES: { from: ['CloudProvider'], to: ['CloudService', 'GraphDatabase'], label: 'Provides', inverse: 'Provided by' },
  SUPPORTS_MODEL: { from: [...SOFTWARE], to: ['GraphModel'], label: 'Data models', inverse: 'Supported by' },
  SUPPORTS_QUERY: { from: [...SOFTWARE], to: ['QueryLanguage'], label: 'Query languages', inverse: 'Supported by' },
  IMPLEMENTS: { from: [...SOFTWARE, 'ReferenceArchitecture', 'Repository'], to: ['Algorithm', 'Standard', 'QueryLanguage', 'Pattern'], label: 'Implements', inverse: 'Implemented by' },
  CONFORMS_TO: { from: [...SOFTWARE], to: ['Standard', 'QueryLanguage'], label: 'Conforms to', inverse: 'Conforming products' },
  BELONGS_TO: { from: '*', to: ['Topic', 'AlgorithmFamily'], label: 'Belongs to', inverse: 'Members' },
  PREREQUISITE_OF: { from: ['Concept', 'Algorithm', 'GraphModel', 'Standard', 'QueryLanguage'], to: ['Concept', 'Algorithm', 'GraphModel', 'Standard', 'QueryLanguage', 'Pattern'], label: 'Prerequisite of', inverse: 'Prerequisites' },
  INTRODUCED_BY: { from: '*', to: ['Paper', 'Book'], label: 'Introduced by', inverse: 'Introduces' },
  AUTHORED: { from: ['Researcher'], to: ['Paper', 'Book'], label: 'Authored', inverse: 'Authors' },
  AFFILIATED_WITH: { from: ['Researcher', 'Lab'], to: ORGS, label: 'Affiliated with', inverse: 'Affiliated people' },
  PUBLISHED_BY: { from: ['Standard', 'QueryLanguage', 'Ontology', 'Dataset', 'Benchmark'], to: ORGS, label: 'Published by', inverse: 'Publishes' },
  DESCRIBES: { from: ['Ontology'], to: ['Industry', 'Topic', 'UseCase', 'Concept'], label: 'Describes', inverse: 'Described by' },
  USES_ONTOLOGY: { from: '*', to: ['Ontology'], label: 'Uses ontology', inverse: 'Used by' },
  DERIVED_FROM: { from: ['Dataset', 'Benchmark', 'Ontology'], to: ['Dataset', 'Ontology', 'Benchmark'], label: 'Derived from', inverse: 'Derivatives' },
  BENCHMARKED_ON: { from: '*', to: ['Benchmark', 'Dataset'], label: 'Benchmarked on', inverse: 'Benchmarked systems' },
  APPLIED_TO: { from: '*', to: ['UseCase', 'Industry'], label: 'Applied to', inverse: 'Applications' },
  ENABLES: { from: ['CloudService', 'GraphDatabase', 'Library'], to: ['UseCase'], label: 'Enables', inverse: 'Enabled by' },
  MAINTAINED_BY: { from: '*', to: ORGS, label: 'Maintained by', inverse: 'Maintains' },
  SUCCEEDED_BY: { from: '*', to: '*', label: 'Succeeded by', inverse: 'Succeeds' },
  FORK_OF: { from: '*', to: '*', label: 'Fork of', inverse: 'Forks' },
  ALTERNATIVE_TO: { from: '*', to: '*', label: 'Alternative to', inverse: 'Alternatives' },
  INTEGRATES_WITH: { from: '*', to: '*', label: 'Integrates with', inverse: 'Integrations' },
  TEACHES: { from: ['Course', 'Book', 'LearningPath'], to: ['Concept', 'Algorithm', 'Standard', 'QueryLanguage', 'Pattern'], label: 'Teaches', inverse: 'Taught by' },
  PART_OF: { from: '*', to: ['LearningPath', 'Topic', 'Pattern', 'ReferenceArchitecture'], label: 'Part of', inverse: 'Parts' },
  RELATED_TO: { from: '*', to: '*', label: 'Related to', inverse: 'Related' },
};

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

export const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'id must be kebab-case');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD');
const tri = z.enum(['yes', 'no', 'partial', 'unknown']);
export type Tri = z.infer<typeof tri>;
const licenseType = z.enum(['open-source', 'open-core', 'source-available', 'proprietary', 'free-proprietary', 'restricted', 'unknown']);

export const LIFECYCLE = ['active', 'preview', 'deprecated', 'archived', 'unknown'] as const;

const source = z.object({
  url: z.url(),
  title: z.string().optional(),
  /** Only set when a human or agent actually opened the URL on that date. */
  accessed: isoDate.optional(),
});

const relation = z.object({
  type: z.enum(RELATION_TYPES),
  target: slug,
  note: z.string().optional(),
});

const links = z
  .object({
    website: z.url(),
    docs: z.url(),
    repo: z.url(),
    paper: z.url(),
    download: z.url(),
    sparql: z.url(),
    api: z.url(),
    wikidata: z.string().regex(/^Q\d+$/),
  })
  .partial()
  .strict();

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Type-specific attribute schemas. Types not listed accept a free-form record. */
export const ATTRIBUTE_SCHEMAS: Partial<Record<EntityType, z.ZodType>> = {
  Topic: z
    .object({ kind: z.enum(['pillar', 'layer']), order: z.number().int(), route: z.string().optional() })
    .strict(),
  GraphDatabase: z
    .object({
      license: z.string(),
      license_type: licenseType,
      deployment: z.array(z.enum(['embedded', 'server', 'distributed', 'managed', 'extension'])).min(1),
      cloud_availability: z.array(slug).default([]),
      reasoning: tri.default('unknown'),
      vector_search: tri.default('unknown'),
      full_text: tri.default('unknown'),
      acid: tri.default('unknown'),
      horizontal_scaling: tri.default('unknown'),
      mcp_server: tri.default('unknown'),
      visualization: z.array(z.string()).default([]),
      drivers: z.array(z.string()).default([]),
      limitations: z.array(z.string()).default([]),
      ldbc_results: z.url().optional(),
      implementation_language: z.string().optional(),
      first_release: z.number().int().optional(),
    })
    .strict(),
  CloudProvider: z
    .object({ category: z.enum(['hyperscaler', 'data-platform', 'dbaas', 'edge']), short: z.string().optional() })
    .strict(),
  CloudService: z
    .object({
      graph_models: z.array(z.string()).default([]),
      ai_capabilities: z.array(z.string()).default([]),
      ontology_support: z.string().optional(),
      scalability: z.string().optional(),
      pricing_model: z.string().optional(),
      deployment: z.array(z.string()).default([]),
      integrations: z.array(z.string()).default([]),
    })
    .strict(),
  QueryLanguage: z
    .object({
      year: z.number().int().optional(),
      status: z.string(),
      paradigm: z.enum(['declarative-pattern', 'traversal', 'sql-extension', 'api-query', 'triple-pattern']).optional(),
      sample: z.string().optional(),
    })
    .strict(),
  Standard: z
    .object({
      year: z.number().int().optional(),
      status: z.string(),
      kind: z.enum(['data-model', 'schema', 'serialization', 'vocabulary', 'mapping', 'validation', 'query', 'protocol']),
      version: z.string().optional(),
    })
    .strict(),
  Ontology: z
    .object({
      domain: z.string(),
      license: z.string().optional(),
      formats: z.array(z.string()).default([]),
      layer: z.enum(['upper', 'mid-level', 'domain', 'vocabulary']).default('domain'),
      obo_foundry: z.boolean().default(false),
    })
    .strict(),
  Dataset: z
    .object({
      domain: z.string(),
      size: z.string().optional(),
      formats: z.array(z.string()).default([]),
      license: z.string().optional(),
      access: z.array(z.enum(['dump', 'sparql', 'api', 'download', 'web'])).default([]),
      update_frequency: z.string().optional(),
      restrictions: z.string().optional(),
      sample_query: z.string().optional(),
    })
    .strict(),
  Algorithm: z
    .object({
      definition_tex: z.string().optional(),
      intuition: z.string(),
      pseudocode: z.string().optional(),
      time_complexity: z.string().optional(),
      space_complexity: z.string().optional(),
      python: z.string().optional(),
      cypher: z.string().optional(),
      sparql: z.string().optional(),
    })
    .strict(),
  Library: z
    .object({
      category: z.enum(['graph-analytics', 'gnn', 'rdf', 'graphrag', 'agent-memory', 'entity-resolution', 'kg-embedding', 'distributed', 'ontology', 'database-client']),
      languages: z.array(z.string()).min(1),
      license: z.string().optional(),
      license_type: licenseType.default('unknown'),
    })
    .strict(),
  VisualizationTool: z
    .object({
      kind: z.enum(['library', 'desktop', 'db-native', 'commercial-sdk']),
      languages: z.array(z.string()).default([]),
      license: z.string().optional(),
      license_type: licenseType.default('unknown'),
      rendering: z.string().optional(),
    })
    .strict(),
  OntologyTool: z
    .object({
      kind: z.enum(['editor', 'reasoner', 'library', 'quality', 'documentation', 'workflow', 'modelling-language']),
      license: z.string().optional(),
      license_type: licenseType.default('unknown'),
    })
    .strict(),
  Pattern: z
    .object({
      category: z.enum(['graphrag', 'ontology-design', 'architecture', 'agent-memory']),
      problem: z.string(),
      solution: z.string(),
      tradeoffs: z.string().optional(),
    })
    .strict(),
  ReferenceArchitecture: z
    .object({
      provider: slug,
      components: z.array(z.string()).min(1),
      flow: z.array(z.string()).default([]),
      authored_by_hub: z.boolean().default(true),
    })
    .strict(),
  Paper: z
    .object({
      year: z.number().int(),
      authors: z.array(z.string()).min(1),
      venue: z.string().optional(),
      doi: z.string().optional(),
      arxiv: z.string().optional(),
    })
    .strict(),
  Researcher: z.object({ field: z.string().optional(), born: z.number().int().optional(), died: z.number().int().optional() }).strict(),
  TimelineEvent: z.object({ date: z.string().regex(/^\d{4}(-\d{2})?(-\d{2})?$/), era: z.string().optional() }).strict(),
  Industry: z.object({ sector: z.enum(['industrial', 'life-sciences', 'financial', 'public', 'digital', 'other']) }).strict(),
  LearningPath: z
    .object({
      audience: z.string(),
      outcome: z.string(),
      steps: z
        .array(z.object({ entity: slug, exercise: z.string(), resource: z.url().optional() }).strict())
        .min(1),
    })
    .strict(),
  Benchmark: z
    .object({ kind: z.enum(['database', 'graph-ml', 'kg-qa', 'analytics', 'rdf']), results_url: z.url().optional() })
    .strict(),
};

export const entitySchema = z
  .object({
    id: slug,
    type: z.enum(ENTITY_TYPES),
    name: z.string().min(1),
    summary: z.string().refine((s) => words(s) <= 40, 'summary must be at most 40 words'),
    aliases: z.array(z.string()).default([]),
    topics: z.array(slug).default([]),
    lenses: z.partialRecord(z.enum(LENS_KEYS), z.string()).default({}),
    body: z.string().optional(),
    attributes: z.record(z.string(), z.unknown()).default({}),
    relations: z.array(relation).default([]),
    links: links.default({}),
    lifecycle: z.enum(LIFECYCLE).default('active'),
    lifecycle_note: z.string().optional(),
    sources: z.array(source).min(1, 'at least one source is required'),
    last_verified: isoDate.optional(),
    verification: z.enum(['verified', 'needs_verification']).default('needs_verification'),
    redirect_to: slug.optional(),
    added: isoDate.optional(),
  })
  .strict()
  .superRefine((e, ctx) => {
    if (e.verification === 'verified') {
      if (!e.last_verified) ctx.addIssue({ code: 'custom', message: 'verified records need last_verified' });
      if (e.sources.some((s) => !s.accessed))
        ctx.addIssue({ code: 'custom', message: 'verified records need an accessed date on every source' });
    }
    const attrSchema = ATTRIBUTE_SCHEMAS[e.type];
    if (attrSchema) {
      const r = attrSchema.safeParse(e.attributes);
      if (!r.success) {
        for (const issue of r.error.issues)
          ctx.addIssue({ code: 'custom', path: ['attributes', ...issue.path.map(String)], message: issue.message });
      }
    }
  });

export type EntityInput = z.input<typeof entitySchema>;
export type Entity = z.output<typeof entitySchema>;

/** Parsed attributes with defaults applied, typed per entity type. */
export function attrs<T = Record<string, any>>(e: Pick<Entity, 'type' | 'attributes'>): T {
  const s = ATTRIBUTE_SCHEMAS[e.type];
  return (s ? s.parse(e.attributes) : e.attributes) as T;
}
