import { ExternalLink, PlayCircle } from "lucide-react";
import { Avatar } from "@/components/ui";
import { renderMarkdown } from "@/lib/markdown";
import type { Block } from "../../blocks";
import { videoSource } from "../../video";

function SectionTitle({ children }: { children: string | undefined }) {
  if (!children) return null;
  return <h3 className="mb-6 text-xl font-semibold tracking-tight text-zinc-900">{children}</h3>;
}

/** Renders one proposal block for the online page and the admin preview. */
export function BlockView({ block: b }: { block: Block }) {
  switch (b.type) {
    case "heading":
      return (
        <div className="pt-6">
          {b.eyebrow && <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">{b.eyebrow}</div>}
          <h2 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-[2rem] sm:leading-tight">{b.text}</h2>
        </div>
      );
    case "text":
      return b.body.trim() ? <div className="prose-post prose-proposal text-[15.5px]" dangerouslySetInnerHTML={{ __html: renderMarkdown(b.body) }} /> : null;
    case "image":
      if (!b.url) return null;
      return (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element -- user content from any host */}
          <img src={b.url} alt={b.caption ?? ""} className="w-full rounded-2xl border border-zinc-200/70 shadow-sm" loading="lazy" />
          {b.caption && <figcaption className="mt-3 text-center text-sm text-zinc-500">{b.caption}</figcaption>}
        </figure>
      );
    case "video": {
      const v = videoSource(b.url);
      if (!v) return null;
      return (
        <figure>
          {v.kind === "embed" && (
            <div className="aspect-video overflow-hidden rounded-2xl bg-zinc-900 shadow-lg ring-1 ring-zinc-900/10">
              <iframe src={v.src} title={b.caption ?? `${v.provider} video`} className="size-full" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen loading="lazy" />
            </div>
          )}
          {v.kind === "file" && <video src={v.src} controls preload="metadata" className="w-full rounded-2xl bg-zinc-900 shadow-lg" />}
          {v.kind === "link" && (
            <a href={v.src} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-5 transition hover:border-[var(--accent)]">
              <PlayCircle className="size-8 text-[var(--accent)]" />
              <span className="font-medium text-zinc-900">{b.caption || "Watch the video"}</span>
              <ExternalLink className="ml-auto size-4 text-zinc-400" />
            </a>
          )}
          {b.caption && v.kind !== "link" && <figcaption className="mt-3 text-center text-sm text-zinc-500">{b.caption}</figcaption>}
        </figure>
      );
    }
    case "timeline":
      return (
        <div>
          <SectionTitle>{b.title}</SectionTitle>
          <ol className="relative space-y-6 border-l-2 border-zinc-200 pl-8">
            {b.items.map((i, n) => (
              <li key={n} className="relative">
                <span className="absolute -left-[43px] flex size-7 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-white ring-4 ring-white">{n + 1}</span>
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-semibold text-zinc-900">{i.phase}</span>
                  {i.duration && <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">{i.duration}</span>}
                </div>
                {i.details && <p className="mt-1 text-sm leading-6 text-zinc-600">{i.details}</p>}
              </li>
            ))}
          </ol>
        </div>
      );
    case "team":
      return (
        <div>
          <SectionTitle>{b.title}</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            {b.members.map((m, n) => (
              <div key={n} className="flex gap-4 rounded-2xl border border-zinc-200/80 bg-white p-5">
                {m.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- user content from any host
                  <img src={m.photoUrl} alt={m.name} className="size-14 shrink-0 rounded-full object-cover" />
                ) : (
                  <Avatar name={m.name || "?"} className="size-14 text-base" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-zinc-900">{m.name}</div>
                  {m.role && <div className="text-sm text-[var(--accent)]">{m.role}</div>}
                  {m.bio && <p className="mt-2 text-sm leading-6 text-zinc-600">{m.bio}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    case "portfolio":
      return (
        <div>
          <SectionTitle>{b.title}</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            {b.items.map((i, n) => {
              const body = (
                <>
                  {i.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- user content from any host
                    <img src={i.imageUrl} alt={i.title} className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-[1.03]" loading="lazy" />
                  )}
                  <div className="p-5">
                    <div className="flex items-center gap-2 font-semibold text-zinc-900">
                      {i.title}
                      {i.url && <ExternalLink className="size-3.5 text-zinc-400 transition group-hover:text-[var(--accent)]" />}
                    </div>
                    {i.description && <p className="mt-1.5 text-sm leading-6 text-zinc-600">{i.description}</p>}
                  </div>
                </>
              );
              const cls = "group block overflow-hidden rounded-2xl border border-zinc-200/80 bg-white transition hover:shadow-lg";
              return i.url ? (
                <a key={n} href={i.url} target="_blank" rel="noopener" className={cls}>{body}</a>
              ) : (
                <div key={n} className={cls}>{body}</div>
              );
            })}
          </div>
        </div>
      );
    case "faq":
      return (
        <div>
          <SectionTitle>{b.title}</SectionTitle>
          <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200/80 bg-white">
            {b.items.map((i, n) => (
              <details key={n} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-zinc-900">
                  {i.question}
                  <span className="text-xl leading-none text-zinc-400 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-zinc-600">{i.answer}</p>
              </details>
            ))}
          </div>
        </div>
      );
    case "divider":
      return <hr className="border-zinc-200" />;
  }
}
