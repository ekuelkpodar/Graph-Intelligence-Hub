# Graph Intelligence Hub

A single, interlinked reference for the graph technology ecosystem (cloud graph services, graph databases, ontologies, knowledge graphs, network science and graph AI) that is **itself a knowledge graph**. Every page is an entity, every link a typed relationship, every fact cites a source.

The spec this implements is the v2 "360°" product & technical specification. This repository contains **Phase 1 (Foundation)**.

## Quick start

```bash
npm install
npm run dev            # validates content, builds the graph, starts Astro on :4321
npm test               # Vitest: graph build rules + the 7 competency questions
npm run build          # graph → astro build → pagefind search index (dist/)
npx wrangler d1 migrations apply gih --local
npx wrangler dev       # the real Worker: static site + /api/* on :8787
```

Branding lives in one place: `site.config.ts` (`SITE_NAME`, `SITE_URL`, `REPO_URL`). `SITE_URL` can also be set as an env var at build time.

## How it works

```
content/<type-dir>/<id>.yaml ──► Zod validation ──► graph build ──► src/generated/hub.json ──► Astro pages (static)
                                (src/lib/model.ts)  (src/lib/graph.ts)  public/data/graph.json, hub.jsonld, hub.ttl, *.csv
                                                                        public/llms.txt
worker/index.ts: serves dist/ as static assets, plus /api/newsletter (D1) and the read-only /api/v1/* JSON API
```

| Path | What |
|---|---|
| `content/` | One YAML file per entity, in a folder per type (`graph-databases/neo4j.yaml`). Git is the database; PRs are the editorial workflow. |
| `src/lib/model.ts` | The hub ontology: 35 entity types, 25 relation types with domain/range rules, the 10 lenses, routes, Zod schemas (strict per-type attributes). |
| `src/lib/graph.ts` | Pure graph build + referential-integrity checks, derived edges, routes, and the `Hub` read index (neighbours, paths). |
| `src/lib/queries.ts` | The 7 competency questions as typed queries (spec §2.5). Shown on `/explore`, tested in `tests/competency.test.ts`. |
| `src/lib/lenses.ts` | The 10-lens view of a topic: direct members plus one hop out (e.g. standards a topic's databases conform to). |
| `src/lib/exports.ts` | JSON, JSON-LD, Turtle, CSV and `llms.txt` generators. |
| `scripts/build-graph.ts` | Runs before every dev/build; **exits non-zero** on any validation error. |
| `scripts/split-seed.ts` | Authoring helper: split a multi-document YAML batch into per-entity files. |
| `src/pages/[...path].astro` | Generates every entity, topic and type-index page from the graph. |
| `worker/index.ts`, `wrangler.jsonc`, `migrations/` | Cloudflare Worker with static assets, D1 for newsletter signups. |

## Adding or editing content

```yaml
id: neo4j                       # permanent kebab-case slug; equals the file name
type: GraphDatabase             # decides the folder (content/graph-databases/)
name: Neo4j
summary: ≤ 40 words, written fresh (no copied vendor text)
topics: [graph-ai]              # optional; types have default topics
attributes: { ... }             # strict per-type schema in ATTRIBUTE_SCHEMAS
relations:
  - { type: SUPPORTS_QUERY, target: cypher }
  - { type: CONFORMS_TO, target: iso-gql, note: "partial; verify" }
links: { website: ..., repo: ..., wikidata: Q... }
lifecycle: active               # active | preview | deprecated | archived | unknown
sources:
  - { url: "https://...", accessed: 2026-12-02 }   # accessed only if actually opened
verification: needs_verification                    # or verified (+ last_verified, accessed on every source)
```

The build fails if: a relation targets a missing ID, a relation breaks its domain/range rule, a record has no sources, a required or unknown attribute is present, the summary exceeds 40 words, the file name ≠ id, or a `verified` record lacks dates.

**Verification status.** All 322 seed records were drafted from well-known official sources and are marked `needs_verification`. Pages show a "Needs verification" badge until a reviewer opens each source, confirms the record, adds `accessed` dates and sets `verification: verified`. Fields with uncertain facts are `unknown` or carry a `note: "verify"`.

## What Phase 1 includes

- Site shell, navigation, interactive SVG hub diagram, dark/light mode.
- Topic pages for 6 pillars + 5 cross-cutting layers with the **10-lens layout** and a completeness meter.
- Entity pages for every type, with lifecycle banners and successors, sources, "Report an issue", and per-page schema.org JSON-LD. Algorithm pages use the full template (KaTeX definition, intuition, pseudocode, complexity, Python, Cypher/GDS).
- Graph-database directory with faceted filters + side-by-side compare (`/compare?ids=a,b`).
- Cross-cloud capability matrix computed from the graph; standards catalog; timeline; learning paths with local progress.
- `/explore` with the 7 competency questions answered live from the graph.
- Pagefind search, sitemap, RSS (`/rss.xml`), `robots.txt`, `llms.txt`, default OG image.
- Exports: `/data/graph.json`, `/data/hub.jsonld`, `/data/hub.ttl`, `/data/<type>.csv`.
- Worker: newsletter signup → D1 (honeypot, pending status) and read-only `/api/v1/{entities,entities/:id,neighbors/:id,search,path}`.

Seed content: 31 databases (incl. archived/deprecated register), 4 hyperscalers + 3 other platforms with 6 services, 31 standards/query languages, 20 datasets + 6 benchmarks, 21 libraries/frameworks, 16 algorithms, 15 ontologies + 7 ontology tools, 8 patterns, 5 reference architectures, 6 learning paths, 26 timeline events, 20 papers.

## Deploying to Cloudflare

1. `npx wrangler login`
2. `npx wrangler d1 create gih` and paste the `database_id` into `wrangler.jsonc`.
3. `npx wrangler d1 migrations apply gih --remote`
4. `npm run deploy` (serves on `graph-intelligence-hub.<account>.workers.dev`).
5. Custom domain: uncomment `routes` in `wrangler.jsonc`, set `SITE_URL`, rebuild, redeploy.

CI (`.github/workflows/ci.yml`) runs validate → typecheck → test → build on every PR and deploys `main`. It needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets and an optional `SITE_URL` repository variable.

## Not yet built (later phases)

- Phase 2: ontology/dataset registries at 100 entries, 50+ algorithms, query-language Rosetta stone, research center via OpenAlex, industries + project gallery, Labs case studies (repo URLs need confirming), Python ingestion scripts.
- Phase 3: Sigma.js graph explorer, algorithm visualizer, SPARQL playground (Oxigraph WASM), DB selector wizard, "Ask the Hub", MCP server, API rate limiting.
- Phase 4: commercial features. Per the spec, pricing must not appear on the site until validated.
- Also pending: newsletter double opt-in, per-page OG images, Playwright smoke tests.
