import Parser from 'rss-parser';

// RSS 피드 목록
const RSS_FEEDS = [
  {
    name: 'TechCrunch AI',
    url: 'https://techcrunch.com/category/artificial-intelligence/feed/',
  },
  {
    name: 'The Verge AI',
    url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
  },
  {
    name: 'MIT Technology Review AI',
    url: 'https://www.technologyreview.com/topic/artificial-intelligence/feed/',
  },
];

// 기본 요청 헤더는 일부 사이트(TechCrunch)가 403으로 차단하므로 브라우저 UA를 지정
const parser = new Parser({
  timeout: 15000,
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
    Accept: 'application/rss+xml, application/xml, text/xml, */*',
  },
});

const IMAGE_EXT_PATTERN = /\.(jpe?g|png|gif|webp|avif|svg)$/i;

// enclosure에서 이미지 URL만 추출 (오디오·비디오 등 다른 타입은 제외)
function extractImageUrl(enclosure) {
  const url = enclosure?.url;
  if (!url || url.length > 1000 || !/^https?:\/\//i.test(url)) return null;

  const type = (enclosure.type || '').toLowerCase();
  if (type) return type.startsWith('image/') ? url : null;

  // type이 없으면 쿼리스트링을 제외한 경로의 확장자로 판단
  try {
    return IMAGE_EXT_PATTERN.test(new URL(url).pathname) ? url : null;
  } catch {
    return null;
  }
}

// URL 정규화: 호스트 소문자, 추적 파라미터·해시·끝 슬래시 제거 (중복 판정용)
export function normalizeUrl(url) {
  try {
    const u = new URL(url);
    u.hash = '';
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid$|gclid$|ref$)/i.test(key)) u.searchParams.delete(key);
    }
    u.hostname = u.hostname.toLowerCase();
    const s = u.toString();
    return s.endsWith('/') && u.pathname !== '/' ? s.slice(0, -1) : s;
  } catch {
    return url;
  }
}

// 단일 RSS 피드 파싱
async function parseFeed(feed) {
  try {
    const result = await parser.parseURL(feed.url);
    return result.items
      .map((item) => ({
        guid: item.guid || item.link,
        originalTitle: item.title,
        originalSummary: item.contentSnippet || item.content || '',
        sourceUrl: item.link ? normalizeUrl(item.link) : item.link,
        sourceName: feed.name,
        // RSS는 dc:creator(creator), Atom은 author 필드에 작성자가 들어옴
        author:
          (item.creator || item.author || '').trim().slice(0, 200) || null,
        imageUrl: extractImageUrl(item.enclosure),
        // 날짜가 없거나 잘못된 항목은 24시간 필터를 우회하지 않도록 null 처리
        publishedAt: item.pubDate ? new Date(item.pubDate) : null,
      }))
      .filter(
        (a) =>
          a.guid &&
          a.originalTitle &&
          a.sourceUrl &&
          a.publishedAt &&
          !isNaN(a.publishedAt.getTime())
      );
  } catch (error) {
    console.error(`RSS 파싱 실패 (${feed.name}):`, error.message);
    return [];
  }
}

// 모든 RSS 피드 병렬 수집 (최근 sinceHours 시간 이내 기사만)
export async function fetchAllFeeds(sinceHours = 24) {
  const results = await Promise.all(RSS_FEEDS.map(parseFeed));
  const since = Date.now() - sinceHours * 60 * 60 * 1000;
  const seen = new Set();
  return results
    .flat()
    .filter((a) => a.publishedAt.getTime() >= since)
    .filter((a) => {
      // 피드 간 URL 중복 제거 (먼저 나온 것 유지)
      if (seen.has(a.sourceUrl)) return false;
      seen.add(a.sourceUrl);
      return true;
    });
}
