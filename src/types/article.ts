export interface Article {
  title: string
  summary: string
  link: string
  source: string
  category: 'ai' | 'opensource' | 'news' | 'general' | 'tools'
  pubDate: string
  fetchedAt?: string
}

export interface OriginalArticle {
  title: string
  link: string
  topic: string
  summary: string
  publishedOn: string | null
  isFeatured: boolean
}
