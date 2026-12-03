import fs from 'fs'
import path from 'path'
import type { Article, OriginalArticle } from '@/types/article'
import { parseOriginalArticles, serverOriginalArticlesUrl } from './original-articles'

export function getArticles(): Article[] {
  const filePath = process.env.ARTICLES_DATA_PATH
    ? path.resolve(process.cwd(), process.env.ARTICLES_DATA_PATH)
    : path.join(process.cwd(), 'data', 'articles.json')
  const raw = fs.readFileSync(filePath, 'utf-8')
  return JSON.parse(raw)
}

export async function getOriginalArticles(): Promise<OriginalArticle[]> {
  try {
    const response = await fetch(serverOriginalArticlesUrl(), {
      signal: AbortSignal.timeout(10000),
    })
    if (!response.ok) return []
    return parseOriginalArticles(await response.json()) ?? []
  } catch {
    return []
  }
}

export function getArticlesByCategory(category: string): Article[] {
  return getArticles().filter(a => a.category === category)
}
