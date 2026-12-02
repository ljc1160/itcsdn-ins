const fs = require('fs')
const path = require('path')

const DEFAULT_MAX_AGE_HOURS = 8

function assertFresh(articles, { now = Date.now(), maxAgeHours = DEFAULT_MAX_AGE_HOURS } = {}) {
  const latest = articles.reduce((value, article) => {
    const publishedAt = new Date(article.fetchedAt || article.pubDate).getTime()
    return Number.isFinite(publishedAt) ? Math.max(value, publishedAt) : value
  }, 0)

  if (!latest) {
    throw new Error('文章数据中没有可用的发布日期')
  }

  const ageHours = (now - latest) / 36e5
  if (ageHours > maxAgeHours) {
    throw new Error(`文章数据已过期：最新 ${new Date(latest).toISOString()}，距今 ${ageHours.toFixed(1)} 小时`)
  }

  return { latest: new Date(latest), ageHours }
}

function main() {
  const filePath = process.env.ARTICLES_DATA_PATH
    ? path.resolve(process.env.ARTICLES_DATA_PATH)
    : path.join(__dirname, '..', 'data', 'articles.json')
  const maxAgeHours = Number(process.env.MAX_DATA_AGE_HOURS || DEFAULT_MAX_AGE_HOURS)
  const articles = JSON.parse(fs.readFileSync(filePath, 'utf8'))
  const { latest, ageHours } = assertFresh(articles, { maxAgeHours })
  console.log(`数据新鲜度正常：最新 ${latest.toISOString()}，距今 ${ageHours.toFixed(1)} 小时`)
}

if (require.main === module) {
  try {
    main()
  } catch (err) {
    console.error(`数据新鲜度检查失败：${err.message}`)
    process.exit(1)
  }
}

module.exports = { assertFresh }
