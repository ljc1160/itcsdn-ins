import Link from 'next/link'
import { OriginalColumns } from '@/components/OriginalArticles'
import { getOriginalArticles } from '@/lib/articles'
import { pageMetadata } from '@/lib/site'

export const metadata = pageMetadata(
  '原创专栏',
  '按主题浏览作者的公众号原创文章，阅读开发、测试与 AI 自动化实践。',
  '/columns'
)

export default async function ColumnsPage() {
  const initialArticles = await getOriginalArticles()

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
      <OriginalColumns initialArticles={initialArticles} />
    </div>
  )
}
