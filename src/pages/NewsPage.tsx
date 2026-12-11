import React, { useEffect, useState } from 'react';
import { Newspaper, Search } from 'lucide-react';
import { NewsArticleItem } from '../types/market';
import { Modal } from '../components/ui/Modal';

export function NewsPage() {
  const [articles, setArticles] = useState<NewsArticleItem[]>([]);
  const [category, setCategory] = useState<'ALL' | 'MARKET' | 'BANKING' | 'HYDROPOWER' | 'IPO' | 'POLICY'>('ALL');
  const [query, setQuery] = useState('');
  const [activeArticle, setActiveArticle] = useState<NewsArticleItem | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (category !== 'ALL') params.set('category', category);
    if (query.trim()) params.set('q', query.trim());
    fetch(`/api/v1/news?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setArticles(d.articles || []));
  }, [category, query]);

  const featured = articles.find((a) => a.isFeatured) || articles[0] || null;
  const rest = featured ? articles.filter((a) => a.id !== featured.id) : articles;
  const photoBriefings = rest.filter((a) => Boolean(a.imageUrl));
  const textStories = rest.filter((a) => !a.imageUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            NEPSE Market News
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Policy briefings, quarterly earnings highlights, hydropower dispatches, and IPO updates
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search news or symbol (NABIL, IPO)..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-[#2563EB] dark:border-[#1E293B] dark:bg-[#111827]"
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
        {(['ALL', 'MARKET', 'BANKING', 'HYDROPOWER', 'IPO', 'POLICY'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#111827] dark:text-[#F8FAFC]'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Featured Story */}
      {featured && (
        <article className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="relative aspect-[16/9] w-full bg-slate-100 lg:col-span-6 lg:aspect-auto dark:bg-slate-800">
              {featured.imageUrl ? (
                <img
                  src={featured.imageUrl}
                  alt={featured.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[220px] items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
                  <Newspaper className="h-10 w-10 text-slate-400" />
                </div>
              )}
            </div>
            <div className="flex flex-col justify-between p-6 lg:col-span-6">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Featured · {featured.category} · {featured.relatedSymbols}
                </div>
                <h2 className="mt-2 text-xl font-bold leading-snug text-[#0F172A] dark:text-[#F8FAFC]">
                  {featured.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {featured.summary}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs dark:border-[#1E293B]">
                <span className="text-slate-500">
                  By {featured.author} · {new Date(featured.publishedAt).toLocaleDateString()}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveArticle(featured)}
                  className="font-semibold text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                >
                  Read Full Story
                </button>
              </div>
            </div>
          </div>
        </article>
      )}

      {/* Photo-Illustrated Sector Briefings */}
      {photoBriefings.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {photoBriefings.map((a) => (
            <article
              key={a.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:border-[#1E293B] dark:bg-[#111827]"
            >
              <div>
                {a.imageUrl && (
                  <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={a.imageUrl}
                      alt={a.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {a.category} · {a.relatedSymbols}
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold leading-snug text-[#0F172A] dark:text-[#F8FAFC]">
                    {a.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {a.summary}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#E2E8F0] px-5 py-3 text-xs dark:border-[#1E293B]">
                <span className="text-slate-500">{a.author}</span>
                <button
                  type="button"
                  onClick={() => setActiveArticle(a)}
                  className="font-medium text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                >
                  Read Article
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Typographic Market Wire Grid */}
      {textStories.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {textStories.map((a) => (
            <article
              key={a.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#1E293B] dark:bg-[#111827]"
            >
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {a.category} · {a.relatedSymbols}
                </div>
                <h3 className="mt-1.5 text-sm font-semibold leading-snug text-[#0F172A] dark:text-[#F8FAFC]">
                  {a.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {a.summary}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs dark:border-[#1E293B]">
                <span className="text-slate-500">{a.author}</span>
                <button
                  type="button"
                  onClick={() => setActiveArticle(a)}
                  className="font-medium text-[#2563EB] hover:underline dark:text-[#3B82F6]"
                >
                  Read Article
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Article Reader Modal */}
      <Modal
        open={Boolean(activeArticle)}
        onClose={() => setActiveArticle(null)}
        title={activeArticle?.title || ''}
        subtitle={
          activeArticle
            ? `${activeArticle.category} · By ${activeArticle.author} · ${activeArticle.relatedSymbols}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {activeArticle && (
          <div className="space-y-4">
            {activeArticle.imageUrl && (
              <div className="aspect-[16/9] overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
                <img
                  src={activeArticle.imageUrl}
                  alt={activeArticle.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {activeArticle.summary}
            </p>
            <div className="space-y-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {activeArticle.content}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
