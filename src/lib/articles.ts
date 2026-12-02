import fs from 'fs'
import path from 'path'
import type { Article, OriginalArticle } from '@/types/article'

export function getArticles(): Article[] {
  const filePath = process.env.ARTICLES_DATA_PATH
    ? path.resolve(process.cwd(), process.env.ARTICLES_DATA_PATH)
    : path.join(process.cwd(), 'data', 'articles.json')
  const raw = fs.readFileSync(filePath, 'utf-8')
  return JSON.parse(raw)
}

export async function getOriginalArticles(): Promise<OriginalArticle[]> {
  const origin = process.env.PLATFORM_API_ORIGIN || 'https://api.itcsdn.com'
  try {
    const response = await fetch(new URL('/api/public/ins/articles', origin), {
      signal: AbortSignal.timeout(10000),
    })
    if (!response.ok) return []
    const articles: unknown = await response.json()
    if (!Array.isArray(articles) || !articles.every(isOriginalArticle)) return []
    return articles
  } catch {
    return []
  }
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
