'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { CuratedCard } from '@/components/CuratedCard'
import { fetchOriginalArticles } from '@/lib/original-articles'
import type { OriginalArticle } from '@/types/article'

type LoadStatus = 'loading' | 'ready' | 'error'

function useLiveOriginalArticles(initialArticles: OriginalArticle[]) {
  const [articles, setArticles] = useState(initialArticles)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void fetchOriginalArticles(controller.signal)
      .then((next) => {
        setArticles(next)
        setStatus('ready')
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error')
      })
    return () => controller.abort()
  }, [attempt])

  return {
    articles,
    status,
    retry() {
      setStatus('loading')
      setAttempt((value) => value + 1)
    },
  }
}

export function FeaturedOriginalArticles({
  initialArticles,
}: {
  initialArticles: OriginalArticle[]
}) {
  const { articles } = useLiveOriginalArticles(initialArticles)
  const curated = useMemo(
    () => articles.filter((article) => article.isFeatured).slice(0, 3),
    [articles]
  )

  if (curated.length === 0) return null

  return (
    <section className="curated-section" aria-labelledby="curated-title">
      <div className="section-heading">
        <h2 id="curated-title">值得慢读</h2>
        <Link className="text-link" href="/columns">
          查看全部原创文章 →
        </Link>
      </div>
      <div className="curated-grid">
        {curated.map((item) => (
          <CuratedCard key={item.link} item={item} />
        ))}
      </div>
    </section>
  )
}

export function OriginalColumns({
  initialArticles,
}: {
  initialArticles: OriginalArticle[]
}) {
  const { articles, status, retry } = useLiveOriginalArticles(initialArticles)
  const topics = useMemo(() => {
    const groups = new Map<string, OriginalArticle[]>()
    for (const item of articles) {
      const group = groups.get(item.topic)
      if (group) group.push(item)
      else groups.set(item.topic, [item])
    }
    return Array.from(groups)
  }, [articles])

  if (topics.length === 0) {
    if (status === 'loading') return <p className="feed-end">正在加载原创文章…</p>
    if (status === 'error') {
      return (
        <div className="empty-state">
          <h3>暂时无法获取原创文章</h3>
          <button onClick={retry}>重新加载</button>
        </div>
      )
    }
    return <p>暂无已发布的原创文章。</p>
  }

  return (
    <div className="curated-section" aria-busy={status === 'loading'}>
      {topics.map(([topic, items]) => (
        <section key={topic} className="column-topic">
          <div className="section-heading">
            <h2>{topic}</h2>
          </div>
          <div className="curated-grid">
            {items.map((item) => (
              <CuratedCard key={item.link} item={item} showSummary />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
