/** Turns a video link into something the page can play. */
export type VideoSource =
  | { kind: "embed"; provider: "YouTube" | "Loom" | "Vimeo"; src: string }
  | { kind: "file"; src: string }
  | { kind: "link"; src: string };

export function videoSource(url: string): VideoSource | null {
  if (!url) return null;
  if (url.startsWith("/files/")) return { kind: "file", src: url };
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "");
  if (host === "youtube.com" || host === "m.youtube.com") {
    const id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1];
    if (id) return { kind: "embed", provider: "YouTube", src: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (host === "youtu.be") {
    const id = u.pathname.slice(1).split("/")[0];
    if (id) return { kind: "embed", provider: "YouTube", src: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (host === "loom.com") {
    const id = u.pathname.match(/^\/(?:share|embed)\/([\w-]+)/)?.[1];
    if (id) return { kind: "embed", provider: "Loom", src: `https://www.loom.com/embed/${id}` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = u.pathname.match(/(\d{6,})/)?.[1];
    if (id) return { kind: "embed", provider: "Vimeo", src: `https://player.vimeo.com/video/${id}` };
  }
  if (/\.(mp4|webm|mov)$/i.test(u.pathname)) return { kind: "file", src: url };
  return { kind: "link", src: url };
}
