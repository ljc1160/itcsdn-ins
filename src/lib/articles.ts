import fs from 'fs'
import path from 'path'
import type { Article, OriginalArticle } from '@/types/article'

export function getArticles(): Article[] {
  const filePath = path.join(process.cwd(), 'data', 'articles.json')
  const raw = fs.readFileSync(filePath, 'utf-8')
  return JSON.parse(raw)
}

export async function getOriginalArticles(): Promise<OriginalArticle[]> {
  const origin = process.env.PLATFORM_API_ORIGIN
  if (!origin && process.env.NODE_ENV === 'development') {
    const raw = fs.readFileSync(path.join(process.cwd(), 'data', 'curated.json'), 'utf-8')
    const local: { title: string; link: string; category: string; note: string }[] = JSON.parse(raw)
    return local.map(({ title, link, category, note }) => ({
      title,
      link,
      topic: category === 'openclaw' ? 'AI 与自动化' : '开发与测试',
      summary: category === 'git' ? '介绍如何使用 Git Flow 管理开发分支。' : note,
      publishedOn: null,
      isFeatured: true,
    }))
  }

  const response = await fetch(new URL('/api/public/ins/articles', origin || 'http://127.0.0.1:5078'), {
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error(`原创文章接口返回 HTTP ${response.status}`)
  const articles: unknown = await response.json()
  if (!Array.isArray(articles) || !articles.every(isOriginalArticle)) {
    throw new Error('原创文章接口返回了无效的文章数据')
  }
  return articles
}

function isOriginalArticle(value: unknown): value is OriginalArticle {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<OriginalArticle>
  return (
    typeof item.title === 'string' &&
    typeof item.topic === 'string' &&
    typeof item.summary === 'string' &&
    typeof item.link === 'string' &&
    item.link.startsWith('https://') &&
    (item.publishedOn === null ||
      (typeof item.publishedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.publishedOn))) &&
    typeof item.isFeatured === 'boolean'
  )
}

export function getArticlesByCategory(category: string): Article[] {
  return getArticles().filter(a => a.category === category)
}
