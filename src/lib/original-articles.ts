import type { OriginalArticle } from '@/types/article'

const defaultPlatformApiOrigin = 'https://api.itcsdn.com'
const publicPlatformApiOrigin =
  process.env.NEXT_PUBLIC_PLATFORM_API_ORIGIN || defaultPlatformApiOrigin

export function serverOriginalArticlesUrl() {
  return new URL(
    '/api/public/ins/articles',
    process.env.PLATFORM_API_ORIGIN || publicPlatformApiOrigin
  ).toString()
}

export async function fetchOriginalArticles(signal: AbortSignal): Promise<OriginalArticle[]> {
  const response = await fetch(
    new URL('/api/public/ins/articles', publicPlatformApiOrigin),
    {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal,
    }
  )
  if (!response.ok) throw new Error(`Original articles request failed: ${response.status}`)
  const articles = parseOriginalArticles(await response.json())
  if (!articles) throw new Error('Original articles response has an invalid shape')
  return articles
}

export function parseOriginalArticles(value: unknown): OriginalArticle[] | null {
  if (!Array.isArray(value) || !value.every(isOriginalArticle)) return null
  return value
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
