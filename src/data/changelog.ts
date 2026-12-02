/** Editorial changelog; also feeds /rss.xml ("What's new"). Newest first. */
export interface ChangelogEntry {
  date: string; // YYYY-MM-DD
  title: string;
  body: string;
}

export const changelog: ChangelogEntry[] = [
  {
    date: '2026-12-02',
    title: 'Phase 1 foundation',
    body:
      'Site shell, 10-lens topic pages, graph-database directory with compare, cross-cloud capability matrix, standards catalog, timeline, learning-path skeletons, and JSON/JSON-LD/Turtle/CSV exports. All seed records are marked "needs verification" pending review.',
  },
];
