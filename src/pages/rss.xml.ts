import type { APIRoute } from 'astro';
import { SITE_NAME, SITE_URL } from '../../site.config';
import { changelog } from '../data/changelog';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = () => {
  const items = changelog
    .map(
      (c) => `<item><title>${esc(c.title)}</title><link>${SITE_URL}/changelog</link><guid isPermaLink="false">${c.date}-${esc(c.title)}</guid><pubDate>${new Date(`${c.date}T00:00:00Z`).toUTCString()}</pubDate><description>${esc(c.body)}</description></item>`,
    )
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(SITE_NAME)}: What's new</title><link>${SITE_URL}</link><description>Changes to the ${esc(SITE_NAME)}</description>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
};
