import { shareImageMeta } from "@/lib/share-images";
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { categoryBySlug, insights, authors } from "@/lib/insights-data";
import { articleContent, type TocItem } from "@/lib/article-content";
import { germanMarketFaq } from "@/lib/german-market-faq";
import { JobSearchReadingTools } from "@/components/job-search-article";
import { AiTakeaways } from "@/components/ai-takeaways";
import { IssueVideo } from "@/components/issue-video";
import { issueVideoFor, latestIssueVideo, youtubeWatchUrl, formatDuration, youtubeEmbedBaseUrl, isoDuration } from "@/lib/issue-videos";
import { issueCovers } from "@/lib/issue-covers";

export const Route = createFileRoute("/$category/$articleSlug")({
  loader: ({ params }) => {
    if (params.category === "growth-systems" && params.articleSlug === "job-search-funnel") {
      throw redirect({ to: "/$category/$articleSlug", params: { category: "ai-marketing-operations", articleSlug: "job-search-funnel" }, statusCode: 301 });
    }
    const category = categoryBySlug(params.category);
    if (!category) throw notFound();
    const article = insights.find(
      (i) =>
        i.slug === params.articleSlug &&
        i.category === params.category &&
        i.status === "published",
    );
    if (!article) throw notFound();
    if (!articleContent[article.slug]) throw notFound();
    return { category, article, author: authors[article.authorKey] };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Article not found - NM Insight" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const { article, category, author } = loaderData;
    const url = `https://insights.nm-insight.com/${params.category}/${params.articleSlug}`;
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: article.title,
      description: article.slug === "job-search-funnel" ? article.metaDescription : article.dek,
      articleSection: category.name,
      inLanguage: "en",
      datePublished: article.datePublished ?? article.date,
      ...(article.dateModified ? { dateModified: article.dateModified } : {}),
      ...(article.wordCount ? { wordCount: article.wordCount } : {}),
      author: {
        "@type": "Person",
        name: author?.name ?? article.author,
        ...(author?.linkedin ? { url: author.linkedin } : {}),
      },
      publisher: {
        "@type": "Organization",
        name: "NM Insight",
        url: "https://nm-insight.com",
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      ...(article.cover ? { image: [article.cover.src] } : {}),
    };
    const video = issueVideoFor(article.slug);
    const videoEmbed = video ? youtubeEmbedBaseUrl(video.youtubeId) : null;
    const videoLd = video && videoEmbed ? {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: video.title,
      description: video.description,
      thumbnailUrl: issueCovers[article.slug]?.src,
      uploadDate: video.publishedAt,
      duration: isoDuration(video.durationSeconds),
      embedUrl: videoEmbed,
    } : null;
    const metaTitle = article.metaTitle ?? `${article.title} - NM Insight`;
    const metaDescription = article.metaDescription ?? article.dek;
    return {
      meta: [
        ...shareImageMeta(article.slug),
        { title: metaTitle },
        { name: "description", content: metaDescription },
        { property: "og:title", content: metaTitle },
        { property: "og:description", content: metaDescription },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        ...(["job-search-funnel", "chatgpt-ads-germany-measurement"].includes(article.slug) ? [
          { name: "twitter:title", content: metaTitle },
          { name: "twitter:description", content: metaDescription },
        ] : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify(jsonLd),
        },
        ...(videoLd ? [{ type: "application/ld+json", children: JSON.stringify(videoLd) }] : []),
        ...(article.slug === "german-advertising-market-2026"
          ? [{
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: germanMarketFaq.map(({ question, answer }) => ({
                  "@type": "Question",
                  name: question,
                  acceptedAnswer: { "@type": "Answer", text: answer },
                })),
              }),
            }]
          : []),
      ],
    };
  },
  component: ArticlePage,
  notFoundComponent: ArticleNotFound,
});

function ArticleNotFound() {
  return (
    <div className="min-h-screen bg-[var(--cream)]">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-6 py-32 text-center">
        <p className="eyebrow">404</p>
        <h1 className="font-display text-4xl text-[var(--ink-deep)] mt-4">
          That article doesn't exist.
        </h1>
        <Link
          to="/"
          className="inline-block mt-8 rounded-full bg-[var(--accent-cyan)] text-[var(--cream)] px-6 py-2.5 text-sm"
        >
          Back to Insights
        </Link>
      </div>
      <SiteFooter />
    </div>
  );
}

function ArticlePage() {
  const { category, article, author } = Route.useLoaderData();
  const content = articleContent[article.slug];
  const isJobSearch = article.slug === "job-search-funnel";
  const isIssueEight = article.slug === "chatgpt-ads-germany-measurement";
  const isMarkdownIssue = isJobSearch || isIssueEight || article.format === "field-guide";
  const [active, setActive] = useState(content.toc[0]?.id ?? "");
  const ownVideo = issueVideoFor(article.slug);
  const nextVideo = ownVideo ? { slug: article.slug, video: ownVideo } : latestIssueVideo();
  const nextVideoArticle = nextVideo ? insights.find((i) => i.slug === nextVideo.slug) : undefined;
  const watchUrl = nextVideo ? youtubeWatchUrl(nextVideo.video.youtubeId) : null;

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    content.toc.forEach((t: TocItem) => {
      const el = document.getElementById(t.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [content]);

  // Related: other published insights, excluding this one
  const related = insights
    .filter((i) => i.slug !== article.slug && i.status === "published")
    .slice(0, 3);
  // If fewer than 3 published, pad with upcoming
  if (related.length < 3) {
    const filler = insights
      .filter(
        (i) =>
          i.slug !== article.slug &&
          i.status === "upcoming" &&
          !related.find((r) => r.slug === i.slug),
      )
      .slice(0, 3 - related.length);
    related.push(...filler);
  }

  return (
    <div className="min-h-screen bg-[var(--cream)]">
      <SiteHeader />
      <main>
        {/* Article hero on dark */}
        <section className="mx-auto max-w-3xl px-6 pt-20 pb-12 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-cyan)]/40 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-[var(--accent-cyan)]">
            {isMarkdownIssue ? `NM INSIGHT · ${category.name.toUpperCase()}` : category.name}
            {article.issue ? ` · ${article.issue}` : ""}
            {article.format === "field-guide" ? " · Field guide" : ""}
          </span>
          <h1 className={`font-display mt-6 ${isMarkdownIssue ? "text-4xl md:text-6xl text-ink-deep" : "text-5xl md:text-6xl text-[var(--ink-deep)]"} leading-[1.05]`}>
            {article.title}
            {article.titleItalicSub ? (
              <span className="block text-[var(--ink-deep)]/55 italic font-normal mt-3 text-3xl md:text-4xl">
                {article.titleItalicSub}
              </span>
            ) : null}
          </h1>
          {isMarkdownIssue && <p className="mt-6 text-lg leading-relaxed text-ink-navy">{article.dek}</p>}
          {isIssueEight ? <>
            <p className="mt-8 text-sm text-ink-navy">NM Insight | AI &amp; Marketing Operations | October 2026 | 9 min read</p>
            <p className="mt-2 text-sm text-ink-navy">By Natalia Marianchyk</p>
          </> :
          <p className={`mt-8 text-sm tracking-wide ${isJobSearch ? "text-ink-navy" : "text-[var(--ink-deep)]/60"}`}>
            By {article.author} · {article.date} · {article.read} read
          </p>}
          {/* The video box shows this cover, so the header omits it when a video exists. */}
          {article.cover && !issueVideoFor(article.slug) && <img src={article.cover.src} alt={article.cover.alt} width={article.cover.width} height={article.cover.height} fetchPriority="high" className="mt-10 w-full aspect-video object-cover rounded-sm" />}
        </section>
        {isJobSearch && <JobSearchReadingTools />}
        <IssueVideo key={`video-${article.slug}`} slug={article.slug} />
        <AiTakeaways key={article.slug} slug={article.slug} />

        {/* Paper article body */}
        <div className="bg-[var(--paper)] text-[#0f172a]">
          <div className="mx-auto max-w-6xl px-6 py-20 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-16">
            {/* Sticky TOC */}
            <aside className="hidden lg:block">
              <div className="sticky top-28">
                <p className="eyebrow !text-[#7a5e2a] mb-4">In this insight</p>
                <ul className="space-y-3 text-sm">
                  {content.toc.map((t: TocItem) => (
                    <li key={t.id}>
                      <a
                        href={`#${t.id}`}
                        className={`block leading-snug border-l-2 pl-3 transition-colors ${
                          active === t.id
                            ? "border-[var(--accent-cyan)] text-[#0f172a] font-medium"
                            : "border-black/10 text-black/55 hover:text-[#0f172a]"
                        }`}
                      >
                        {t.label}
                      </a>
                    </li>
                  ))}
                </ul>
                <div className="mt-10 hairline !border-black/10" />
                <p className="mt-6 text-xs uppercase tracking-[0.14em] text-black/45">Share</p>
                <div className="mt-3 flex gap-3 text-sm text-black/60">
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=https://insights.nm-insight.com/${article.category}/${article.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--ink-navy)]"
                  >
                    LinkedIn
                  </a>
                  <a
                    href={`https://insights.nm-insight.com/${article.category}/${article.slug}`}
                    className="hover:text-[var(--ink-navy)]"
                  >
                    Copy link
                  </a>
                </div>
              </div>
            </aside>

            {/* Body */}
            <article id={isJobSearch ? "job-search-article-body" : undefined} aria-label={isMarkdownIssue ? article.title : undefined} className="font-serif min-w-0">
              <content.Body />

              {/* Byline block */}
              <div className="mt-16 border-t border-black/10 pt-10 grid grid-cols-[64px_1fr] gap-5">
                {author.image ? (
                  <a
                    href={authors.natalia.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Natalia Marianchyk on LinkedIn"
                    className="block h-16 w-16 overflow-hidden rounded-full border border-[var(--accent-cyan)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-cyan)] focus-visible:ring-offset-2"
                  >
                    <img
                      src={author.image}
                      alt={author.name}
                      className="h-full w-full object-cover"
                    />
                  </a>
                ) : (
                  <div className="h-16 w-16 rounded-full bg-[var(--cream-deep)] text-[var(--accent-cyan)] flex items-center justify-center font-display text-xl border border-[var(--accent-cyan)]/40">
                    NM
                  </div>
                )}
                <div>
                  <p className="font-display text-lg text-[var(--ink-navy)]">{author.name}</p>
                  <p className="mt-1 text-sm text-black/65 font-sans leading-relaxed">
                    {author.bio}
                  </p>
                  <p className="mt-2 text-xs text-black/45 font-sans">
                    <a
                      href={authors.natalia.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[var(--ink-navy)] underline decoration-black/20"
                    >
                      {author.name === "NM Editorial" ? "Natalia Marianchyk on LinkedIn" : "Connect on LinkedIn"}
                    </a>
                    <span className="mx-2">·</span>
                    <a
                      href="https://nm-insight.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[var(--ink-navy)]"
                    >
                      nm-insight.com
                    </a>
                  </p>
                </div>
              </div>
            </article>
          </div>
        </div>

        {/* End CTA on dark */}
        <section className="bg-[var(--cream-deep)]">
          <div className="mx-auto max-w-5xl px-6 py-24 text-center">
            <p className="eyebrow">{nextVideo && watchUrl ? "Watch next" : "Keep reading"}</p>
            <h2 className="font-display text-4xl md:text-5xl text-[var(--ink-deep)] mt-4 leading-tight">
              {nextVideo && watchUrl
                ? `${nextVideo.slug === article.slug ? "This issue" : nextVideoArticle?.issue ?? "This issue"}, in ${formatDuration(nextVideo.video.durationSeconds)} minutes.`
                : "One editorial email per month. No noise."}
            </h2>
            {nextVideo && watchUrl && <p className="mt-5 text-[var(--ink-deep)]/65 max-w-xl mx-auto">
              {nextVideo.video.title}
            </p>}
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              {nextVideo && watchUrl && <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[var(--accent-cyan)] text-[var(--cream)] px-7 py-3 text-sm font-medium hover:brightness-110"
              >
                Watch on YouTube ↗
              </a>}
              <Link
                to="/"
                hash="updates"
                className={nextVideo && watchUrl
                  ? "rounded-full border border-[var(--ink-deep)]/25 text-[var(--ink-deep)] px-7 py-3 text-sm hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)]"
                  : "rounded-full bg-[var(--accent-cyan)] text-[var(--cream)] px-7 py-3 text-sm font-medium hover:brightness-110"}
              >
                Get new issues by email
              </Link>
            </div>
            {nextVideo && watchUrl && <p className="mt-5 text-xs text-[var(--ink-deep)]/60">One email per month. No noise.</p>}
          </div>
        </section>


        {/* Related insights */}
        <section className="bg-[var(--cream)] border-t border-[var(--ink-deep)]/8">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="flex items-end justify-between mb-10">
              <div>
                <p className="eyebrow">Continue reading</p>
                <h3 className="font-display text-3xl text-[var(--ink-deep)] mt-2">
                  Related insights
                </h3>
              </div>
              <Link to="/" className="text-sm text-[var(--accent-cyan)] hover:underline">
                All insights →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((r) => {
                const cat = categoryBySlug(r.category);
                if (!cat) return null;
                const card = (
                  <>
                    <span className="text-[11px] uppercase tracking-[0.18em] text-[#0a8a8d] font-semibold">
                      {cat.name}
                    </span>
                    <h4 className="font-display text-xl mt-3 leading-snug text-[var(--ink-navy)] group-hover:text-[#0a8a8d]">
                      {r.title}
                    </h4>
                    <div className="mt-auto pt-6 text-xs text-black/55 font-sans flex justify-between">
                      <span>{r.read} read</span>
                      <span>{r.status === "published" ? "Read →" : "Upcoming"}</span>
                    </div>
                  </>
                );
                return r.status === "published" ? (
                  <Link
                    key={r.slug}
                    to="/$category/$articleSlug"
                    params={{ category: r.category, articleSlug: r.slug }}
                    className="group bg-[var(--paper)] text-[#0f172a] rounded-sm p-7 flex flex-col min-h-[220px] hover:-translate-y-0.5 transition-transform"
                  >
                    {card}
                  </Link>
                ) : (
                  <article
                    key={r.slug}
                    className="group bg-[var(--paper)]/90 text-[#0f172a] rounded-sm p-7 flex flex-col min-h-[220px]"
                  >
                    {card}
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
