/**
 * Single source of truth for branding and deployment URLs.
 * Change SITE_NAME / SITE_URL here when the domain is bought (spec §0, §7).
 */
export const SITE_NAME = 'Graph Intelligence Hub';
export const SITE_TAGLINE =
  'A 360° knowledge graph of graph technology: clouds, graph databases, ontologies, knowledge graphs, network science and graph AI.';

/** Canonical origin, without a trailing slash. Override with the SITE_URL env var at build time. */
export const SITE_URL = (process.env.SITE_URL ?? 'https://graph-intelligence-hub.workers.dev').replace(/\/$/, '');

/** Used for "Report an issue" links. TODO: confirm once the GitHub remote exists. */
export const REPO_URL = 'https://github.com/ekuelkpodar/Graph-Intelligence-Hub';
export const ISSUE_URL = `${REPO_URL}/issues/new?template=content-issue.yml`;

/** Vocabulary namespace for the RDF exports. */
export const VOCAB_NS = `${SITE_URL}/vocab#`;
