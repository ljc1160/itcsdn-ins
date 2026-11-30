import Link from 'next/link'
import { getArticles, getOriginalArticles } from '@/lib/articles'
import { pageMetadata } from '@/lib/site'
import { CuratedCard } from '@/components/CuratedCard'
import { ArticleExplorer } from '@/components/ArticleExplorer'
export const metadata = pageMetadata(
  'AI 前沿、开源项目与开发者资讯',
  'INS 技术雷达聚合人工智能、开源项目、开发工具与技术社区内容，支持关键词搜索与信源筛选，帮助开发者发现值得阅读的技术动态。',
  '/'
)
export default async function Home() {
  const articles = getArticles()
  const curated = (await getOriginalArticles()).filter((article) => article.isFeatured).slice(0, 3)
  return (
    <>
      <section className="home-hero">
        <div className="hero-copy">
          <p className="hero-eyebrow">
            <span></span>来自真实信源，保持独立视角
          </p>
          <h1>
            技术的下一步，
            <br />
            在这里看见。
          </h1>
          <p className="hero-description">
            从 AI 前沿到开源世界，从新工具到新观点。
            <br className="desktop-break" />
            把纷繁的信息，整理成值得你停下来的发现。
          </p>
          <div className="hero-bottom">
            <a className="primary-button" href="#discover">
              开始探索 <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
        <div className="radar-panel" aria-hidden="true">
          <div className="radar-top">
            <span>Signal / Discovery</span>
            <span>INS</span>
          </div>
          <svg viewBox="0 0 420 290" fill="none">
            <circle cx="220" cy="146" r="110" />
            <circle cx="220" cy="146" r="78" />
            <circle cx="220" cy="146" r="43" />
            <path d="M220 18v256M92 146h256" />
            <path d="m139 65 162 162m-162 0L301 65" strokeDasharray="3 7" />
            <g className="radar-scan">
              <path
                d="M220 146V36a110 110 0 0 1 94 53Z"
                fill="currentColor"
                fillOpacity=".08"
                stroke="none"
              />
              <path d="m220 146 94-57" className="radar-ray" />
            </g>
            <circle className="radar-dot" cx="266" cy="94" r="5" />
            <circle className="radar-dot" cx="151" cy="170" r="4" />
            <circle className="radar-dot" cx="279" cy="207" r="4" />
            <circle cx="220" cy="146" r="5" fill="currentColor" />
            <text x="280" y="82">
              AI
            </text>
            <text x="70" y="191">
              Open source
            </text>
            <text x="292" y="228">
              Tools
            </text>
          </svg>
          <div className="radar-foot">
            <span>连接信源，发现新知。</span>
            <span>↗</span>
          </div>
        </div>
      </section>
      {curated.length > 0 && (
        <section className="curated-section" aria-labelledby="curated-title">
          <div className="section-heading">
            <h2 id="curated-title">值得慢读</h2>
            <Link className="text-link" href="/columns">查看全部原创文章 →</Link>
          </div>
          <div className="curated-grid">
            {curated.map((item) => (
              <CuratedCard key={item.link} item={item} />
            ))}
          </div>
        </section>
      )}
      <ArticleExplorer articles={articles} />
    </>
  )
}
