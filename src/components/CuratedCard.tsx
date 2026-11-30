import type { OriginalArticle } from '@/types/article'

export function CuratedCard({ item, showSummary = false }: { item: OriginalArticle; showSummary?: boolean }) {
  return (
    <article className="curated-card">
      <div className="curated-meta">
        <span>{item.topic}</span>
        <span>公众号原创</span>
      </div>
      <h3>
        <a href={item.link} target="_blank" rel="noopener noreferrer">
          {item.title}
        </a>
      </h3>
      {showSummary && item.summary && <p className="curated-summary">{item.summary}</p>}
      <div className="curated-bottom">
        {item.publishedOn && <time dateTime={item.publishedOn}>{item.publishedOn}</time>}
        <a href={item.link} target="_blank" rel="noopener noreferrer" aria-label={`阅读原文：${item.title}`}>
          阅读原文 <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  )
}
