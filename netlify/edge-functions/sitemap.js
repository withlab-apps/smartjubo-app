// /sitemap.xml — 교회 목록으로 자동으로 만듭니다 (검색엔진용).

const LIST = 'https://raw.githubusercontent.com/withlab-apps/smartjubo-data/main/churches/index.json';

export default async (request) => {
  const origin = new URL(request.url).origin;
  const list = await (await fetch(LIST)).json();
  const urls = list
    .filter((c) => c && /^[a-z0-9][a-z0-9-]{1,29}$/.test(c.id || ''))
    .map((c) => `  <url><loc>${origin}/${c.id}/</loc></url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};

export const config = { path: '/sitemap.xml' };
