const RSSParser = require('rss-parser')
const fs = require('fs')
const path = require('path')

const PER_SOURCE_LIMIT = 50
const TOTAL_LIMIT = 400
const FETCH_CONCURRENCY = 4
const TRENDING_URL = 'https://github.com/trending'
const USER_AGENT = 'Mozilla/5.0 (compatible; itcsdn-ins/1.0; +https://ins.itcsdn.com)'

const parser = new RSSParser({
  timeout: 15000,
  headers: {
    'User-Agent': USER_AGENT,
    Accept: 'application/atom+xml, application/rss+xml, application/xml, text/xml, */*',
  },
})

const RSS_SOURCES = [
  // 英文源（GitHub Explore 的 atom 接口已恒定 406，改为解析 trending 页面）
  { url: 'https://news.ycombinator.com/rss',                     source: 'Hacker News',           category: 'news' },
  { url: 'https://www.reddit.com/r/programming.rss',             source: 'Reddit/programming',    category: 'news' },
  { url: 'https://www.reddit.com/r/MachineLearning.rss',         source: 'Reddit/ML',             category: 'ai' },
  { url: 'https://arxiv.org/rss/cs.AI',                          source: 'arXiv AI',              category: 'ai' },
  { url: 'https://huggingface.co/blog/feed.xml',                 source: 'HuggingFace Blog',      category: 'ai' },
  // 中文源
  { url: 'http://www.ruanyifeng.com/blog/atom.xml',              source: '阮一峰博客',             category: 'news' },
  { url: 'https://www.v2ex.com/index.xml',                       source: 'V2EX',                  category: 'news' },
  { url: 'https://sspai.com/feed',                               source: '少数派',                 category: 'tools' },
  // InfoQ 的 feed 把北京时间标成 GMT，需要按 +08:00 重新解析
  { url: 'https://www.infoq.cn/feed',                            source: 'InfoQ 中文',             category: 'news', utcOffset: 8 },
  { url: 'https://www.cnblogs.com/rss',                          source: '博客园',                 category: 'news' },
  { url: 'https://www.oschina.net/news/rss',                     source: 'OSCHINA',               category: 'opensource' },
]

function pubTime(article) {
  const t = new Date(article.pubDate).getTime()
  return isNaN(t) ? 0 : t
}

function chinaDayStart(value = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value))
  const part = type => parts.find(item => item.type === type)?.value
  return new Date(`${part('year')}-${part('month')}-${part('day')}T00:00:00+08:00`).toISOString()
}

function dedup(articles) {
  const seen = new Set()
  const unique = articles.filter(a => {
    if (!a.link || seen.has(a.link)) return false
    seen.add(a.link)
    return true
  })

  // 先按来源分组，每个源只取最新 50 条，避免 arXiv 这类大 feed 占满全部名额
  const bySource = new Map()
  for (const article of unique) {
    const list = bySource.get(article.source) || []
    list.push(article)
    bySource.set(article.source, list)
  }
  const capped = []
  for (const list of bySource.values()) {
    capped.push(
      ...list.sort((a, b) => pubTime(b) - pubTime(a)).slice(0, PER_SOURCE_LIMIT)
    )
  }

  // 合并后按日期降序，保留最新 400 条
  return capped.sort((a, b) => pubTime(b) - pubTime(a)).slice(0, TOTAL_LIMIT)
}

function parseTrending(html, { source, category, now = new Date() }) {
  const fetchedAt = new Date(now).toISOString()
  const pubDate = chinaDayStart(now)
  return [...html.matchAll(/<article class="Box-row">([\s\S]*?)<\/article>/g)]
    .map(([, block]) => {
      const heading = block.match(/<h2[\s\S]*?<\/h2>/)?.[0] || ''
      const repo = heading.match(/href="\/([^"?#]+)"/)?.[1]
      if (!repo) return null
      const description = block.match(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/)?.[1] || ''
      const summary = description
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .trim()
      return {
        title: repo,
        summary,
        link: `https://github.com/${repo}`,
        source,
        category,
        pubDate,
        fetchedAt,
      }
    })
    .filter(Boolean)
}

async function fetchTrending({ source, category }) {
  try {
    const res = await fetch(TRENDING_URL, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) throw new Error(`Status code ${res.status}`)
    return { articles: parseTrending(await res.text(), { source, category }) }
  } catch (err) {
    console.error(`抓取 ${source} 失败:`, errorMessage(err))
    return { articles: [] }
  }
}

function errorMessage(err) {
  return err?.message || err?.code || String(err)
}

async function mapLimited(items, limit, mapper) {
  const results = new Array(items.length)
  let next = 0

  async function worker() {
    while (next < items.length) {
      const index = next++
      results[index] = await mapper(items[index])
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker())
  )
  return results
}

function normalizePubDate(value, utcOffset = 0) {
  if (!value) return ''
  if (!utcOffset) return value
  // 去掉源里错误的 GMT 后缀，按真实偏移重新解析
  const sign = utcOffset > 0 ? '+' : '-'
  const offset = `${sign}${String(Math.abs(utcOffset)).padStart(2, '0')}00`
  const date = new Date(`${value.replace(/\s*(GMT|UTC)$/i, '')} ${offset}`)
  return isNaN(date.getTime()) ? value : date.toISOString()
}

async function fetchFeed({ url, source, category, utcOffset = 0 }) {
  try {
    const feed = await parser.parseURL(url)
    return {
      articles: feed.items.map(item => ({
        title: item.title || '',
        summary: item.contentSnippet || item.summary || '',
        link: item.link || '',
        source,
        category,
        pubDate: normalizePubDate(item.pubDate, utcOffset) || item.isoDate || new Date().toISOString(),
      })),
    }
  } catch (err) {
    console.error(`抓取 ${source} 失败:`, errorMessage(err))
    return { articles: [] }
  }
}

function mergeBySource(freshArticles, previousArticles, sources) {
  const freshBySource = groupBySource(freshArticles)
  const previousBySource = groupBySource(previousArticles)
  const merged = []

  for (const source of sources) {
    const fresh = freshBySource.get(source)
    merged.push(...(fresh?.length ? fresh : previousBySource.get(source) || []))
  }

  return dedup(merged)
}

function groupBySource(articles) {
  const grouped = new Map()
  for (const article of articles) {
    const list = grouped.get(article.source) || []
    list.push(article)
    grouped.set(article.source, list)
  }
  return grouped
}

function readArticles(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch {
    return []
  }
}

async function main() {
  console.log('正在抓取 RSS 数据源...')
  const [results, trending] = await Promise.all([
    mapLimited(RSS_SOURCES, FETCH_CONCURRENCY, fetchFeed),
    fetchTrending({ source: 'GitHub Trending', category: 'opensource' }),
  ])
  const outPath = process.env.ARTICLES_OUTPUT_PATH
    ? path.resolve(process.env.ARTICLES_OUTPUT_PATH)
    : path.join(__dirname, '..', 'data', 'articles.json')
  const fallbackPath = process.env.ARTICLES_FALLBACK_PATH
    ? path.resolve(process.env.ARTICLES_FALLBACK_PATH)
    : outPath
  const previous = readArticles(fallbackPath)
  const sources = [...RSS_SOURCES.map(source => source.source), 'GitHub Trending']
  const freshArticles = [...results.flatMap(result => result.articles), ...trending.articles]
  const refreshedSources = new Set(freshArticles.map(article => article.source))
  const missingSources = sources.filter(source => !refreshedSources.has(source))
  console.log(`本轮刷新来源 ${refreshedSources.size}/${sources.length}`)
  if (missingSources.length) {
    console.warn(`以下来源沿用旧数据：${missingSources.join('、')}`)
  }
  const articles = mergeBySource(freshArticles, previous, sources)
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, JSON.stringify(articles, null, 2))
  console.log(`完成。已写入 ${articles.length} 篇文章。`)
}

if (require.main === module) {
  main()
    // rss-parser 超时只 reject 不销毁请求，残留连接会让进程不退出，
    // Actions 里会一直挂到 6 小时上限被取消，所以写完必须显式退出
    .then(() => process.exit(0))
    .catch(err => {
      console.error(err)
      process.exit(1)
    })
}

module.exports = { chinaDayStart, dedup, mergeBySource, parseTrending, normalizePubDate }
