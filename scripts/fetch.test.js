const { dedup, parseTrending, normalizePubDate } = require('./fetch')

test('dedup 移除相同链接的文章', () => {
  const articles = [
    { title: 'A', link: 'https://example.com/1', summary: '', source: 'HN', category: 'news', pubDate: '' },
    { title: 'A duplicate', link: 'https://example.com/1', summary: '', source: 'HN', category: 'news', pubDate: '' },
    { title: 'B', link: 'https://example.com/2', summary: '', source: 'HN', category: 'news', pubDate: '' },
  ]
  const result = dedup(articles)
  expect(result).toHaveLength(2)
  expect(result[0].link).toBe('https://example.com/1')
  expect(result[1].link).toBe('https://example.com/2')
})

test('normalizePubDate 修正 InfoQ 把北京时间标成 GMT 的问题', () => {
  expect(normalizePubDate('Tue, 01 Dec 2026 21:40:58 GMT', 8)).toBe('2026-12-01T13:40:58.000Z')
})

test('normalizePubDate 无偏移时保持原值', () => {
  const value = 'Mon, 30 Nov 2026 22:15:02 GMT'
  expect(normalizePubDate(value)).toBe(value)
})

test('parseTrending 从 trending 页面提取仓库', () => {
  const html = `
    <article class="Box-row">
      <h2 class="h3 lh-condensed"><a href="/owner/repo">owner / repo</a></h2>
      <p class="col-9 color-fg-muted">一个 <b>示例</b> &amp; 仓库</p>
    </article>`
  const result = parseTrending(html, { source: 'GitHub Trending', category: 'opensource' })
  expect(result).toHaveLength(1)
  expect(result[0].title).toBe('owner/repo')
  expect(result[0].link).toBe('https://github.com/owner/repo')
  expect(result[0].summary).toBe('一个 示例 & 仓库')
})

test('dedup 每个来源最多保留最新 50 篇', () => {
  const articles = Array.from({ length: 250 }, (_, i) => ({
    title: `Article ${i}`,
    link: `https://example.com/${i}`,
    summary: '',
    source: 'HN',
    category: 'news',
    pubDate: new Date(2026, 0, i + 1).toISOString(),
  }))
  const result = dedup(articles)
  expect(result).toHaveLength(50)
  expect(result[0].title).toBe('Article 249')
  expect(result[49].title).toBe('Article 200')
})

test('dedup 总数最多保留最新 400 篇', () => {
  const articles = Array.from({ length: 10 }, (_, s) =>
    Array.from({ length: 50 }, (_, i) => ({
      title: `S${s}-${i}`,
      link: `https://example.com/${s}/${i}`,
      summary: '',
      source: `Source ${s}`,
      category: 'news',
      pubDate: new Date(2026, 0, i + 1).toISOString(),
    }))
  ).flat()
  const result = dedup(articles)
  expect(result).toHaveLength(400)
})
