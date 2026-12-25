// /교회ID/ 화면의 제목·설명·링크 미리보기를 교회 이름으로 바꿔 보냅니다 (검색·카톡용).
// 교회 목록은 데이터 저장소의 churches/index.json — 교회를 추가해도 이 파일은 그대로입니다.

const LIST = 'https://raw.githubusercontent.com/withlab-apps/smartjubo-data/main/churches/index.json';

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export default async (request, context) => {
  const url = new URL(request.url);
  const id = url.pathname.split('/').filter(Boolean)[0] || '';
  if (request.method !== 'GET' || !/^[a-z0-9][a-z0-9-]{1,29}$/.test(id)) return;

  const list = await (await fetch(LIST)).json();
  const church = list.find((c) => c && c.id === id);
  if (!church || !church.name) return;

  const res = await context.next();
  if (res.status !== 200 || !(res.headers.get('content-type') || '').includes('text/html')) return res;

  const title = esc(church.name + ' 스마트주보');
  const desc = esc(church.name + ' 스마트주보. 주일예배순서, 교회생활 소식, 성도의 교제를 스마트폰에서 바로 확인하세요.');
  const link = esc(url.origin + '/' + id + '/');

  const html = (await res.text())
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>\n<link rel="canonical" href="${link}">\n<meta property="og:url" content="${link}">`)
    .replace(/(<meta name="description" content=")[^"]*(")/, (m, a, b) => a + desc + b)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, (m, a, b) => a + title + b)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, (m, a, b) => a + desc + b);

  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.delete('etag');
  return new Response(html, { status: 200, headers });
};

// 문제가 생기면 원래 화면을 그대로 보여 줍니다.
export const config = { path: ['/:church', '/:church/'], onError: 'bypass' };
