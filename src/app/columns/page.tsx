import Link from 'next/link'
import { CuratedCard } from '@/components/CuratedCard'
import { getOriginalArticles } from '@/lib/articles'
import { pageMetadata } from '@/lib/site'
import type { OriginalArticle } from '@/types/article'

export const metadata = pageMetadata(
  '原创专栏',
  '按主题浏览作者的公众号原创文章，阅读开发、测试与 AI 自动化实践。',
  '/columns'
)

export default async function ColumnsPage() {
  const articles = await getOriginalArticles()
  const topics = new Map<string, OriginalArticle[]>()
  for (const item of articles) {
    const group = topics.get(item.topic)
    if (group) group.push(item)
    else topics.set(item.topic, [item])
  }

  return (
    <div className="about-page">
      <nav className="breadcrumb" aria-label="面包屑">
        <Link href="/">发现</Link>
        <span>/</span>
        <span aria-current="page">原创专栏</span>
      </nav>
      <header className="category-header">
        <h1>原创专栏</h1>
        <p>按主题浏览公众号文章，点击标题阅读原文。</p>
      </header>
      <div className="curated-section">
        {topics.size === 0 && <p>暂无已发布的原创文章。</p>}
        {Array.from(topics, ([topic, items]) => (
          <section key={topic} className="column-topic">
            <div className="section-heading"><h2>{topic}</h2></div>
            <div className="curated-grid">
              {items.map((item) => <CuratedCard key={item.link} item={item} showSummary />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
