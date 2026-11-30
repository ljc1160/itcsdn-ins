import type { MetadataRoute } from 'next'
import { getArticles } from '@/lib/articles'
import { SITE_URL, categories } from '@/lib/site'
export const dynamic = 'force-static'
export default function sitemap(): MetadataRoute.Sitemap {
  const articles = getArticles()
  return [
    ...categories.map((c) => ({ url: SITE_URL + c.href })),
    { url: SITE_URL + '/about' },
    { url: SITE_URL + '/columns' },
    ...Array.from({ length: Math.ceil(articles.length / 36) }, (_, i) => ({
      url: `${SITE_URL}/archive/${i + 1}`,
    })),
  ]
}
