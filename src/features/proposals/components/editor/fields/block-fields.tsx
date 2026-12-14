"use client";

import { MERGE_FIELDS, type Block } from "../../../blocks";
import { videoSource } from "../../../video";
import { UploadButton } from "../upload-button";
import { ListFields } from "./list-fields";

type Props<B extends Block> = { block: B; onChange: (b: B) => void; brandId: string };

function TitleInput({ value, onChange, placeholder }: { value?: string; onChange: (v: string) => void; placeholder: string }) {
  return <input className="input font-medium" value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

function MediaUrl({ value, onChange, brandId, accept, placeholder, hint }: { value: string; onChange: (v: string) => void; brandId: string; accept: string; placeholder: string; hint?: string }) {
  return (
    <div>
      <div className="flex items-start gap-2">
        <input className="input" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        <UploadButton brandId={brandId} accept={accept} onUploaded={onChange} />
      </div>
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

/** The inputs for one block, by type. */
export function BlockFields({ block: b, onChange, brandId }: Props<Block>) {
  switch (b.type) {
    case "heading":
      return (
        <div className="grid gap-2.5 sm:grid-cols-[180px_1fr]">
          <input className="input text-xs uppercase tracking-wider" value={b.eyebrow ?? ""} placeholder="Small label (optional)" onChange={(e) => onChange({ ...b, eyebrow: e.target.value })} />
          <input className="input text-base font-semibold" value={b.text} placeholder="Section heading" onChange={(e) => onChange({ ...b, text: e.target.value })} />
        </div>
      );
    case "text":
      return (
        <div>
          <textarea
            className="input min-h-36 font-[450] leading-6"
            rows={6}
            value={b.body}
            placeholder={"Write here. **bold**, - lists, [links](https://…) work."}
            onChange={(e) => onChange({ ...b, body: e.target.value })}
          />
          <p className="mt-1 text-xs text-zinc-500">
            Markdown supported. Merge fields: {MERGE_FIELDS.map((f) => `{{${f}}}`).join(", ")}
          </p>
        </div>
      );
    case "image":
      return (
        <div className="space-y-2.5">
          <MediaUrl value={b.url} onChange={(url) => onChange({ ...b, url })} brandId={brandId} accept="image/*" placeholder="Image link (https://…) or upload" hint="PNG, JPG, WebP or GIF up to 5 MB." />
          {b.url && (
            // eslint-disable-next-line @next/next/no-img-element -- preview of user content
            <img src={b.url} alt="" className="max-h-48 rounded-lg border border-zinc-200 object-contain" />
          )}
          <input className="input" value={b.caption ?? ""} placeholder="Caption (optional)" onChange={(e) => onChange({ ...b, caption: e.target.value })} />
        </div>
      );
    case "video": {
      const v = videoSource(b.url);
      return (
        <div className="space-y-2.5">
          <MediaUrl
            value={b.url}
            onChange={(url) => onChange({ ...b, url })}
            brandId={brandId}
            accept="video/mp4,video/webm,video/quicktime"
            placeholder="YouTube, Loom or Vimeo link, or upload a short clip"
            hint={v ? (v.kind === "embed" ? `${v.provider} video, plays inside the proposal.` : v.kind === "file" ? "Video file, plays inside the proposal." : "Shown as a link (not a recognised video host).") : "Uploads up to 40 MB. Use YouTube or Loom for longer videos."}
          />
          <input className="input" value={b.caption ?? ""} placeholder="Caption (optional)" onChange={(e) => onChange({ ...b, caption: e.target.value })} />
        </div>
      );
    }
    case "timeline":
      return (
        <div className="space-y-3">
          <TitleInput value={b.title} onChange={(title) => onChange({ ...b, title })} placeholder="Section title, e.g. Timeline" />
          <ListFields
            brandId={brandId}
            items={b.items}
            onChange={(items) => onChange({ ...b, items })}
            empty={() => ({ phase: "", duration: "", details: "" })}
            addLabel="Add phase"
            fields={[
              { key: "phase", label: "Phase", placeholder: "Design" },
              { key: "duration", label: "Duration", placeholder: "Weeks 2-3" },
              { key: "details", label: "Details", kind: "textarea" },
            ]}
          />
        </div>
      );
    case "team":
      return (
        <div className="space-y-3">
          <TitleInput value={b.title} onChange={(title) => onChange({ ...b, title })} placeholder="Section title, e.g. Your team" />
          <ListFields
            brandId={brandId}
            items={b.members}
            onChange={(members) => onChange({ ...b, members })}
            empty={() => ({ name: "", role: "" })}
            addLabel="Add person"
            fields={[
              { key: "name", label: "Name" },
              { key: "role", label: "Role" },
              { key: "photoUrl", label: "Photo", kind: "image", wide: true },
              { key: "bio", label: "Short bio", kind: "textarea" },
            ]}
          />
        </div>
      );
    case "portfolio":
      return (
        <div className="space-y-3">
          <TitleInput value={b.title} onChange={(title) => onChange({ ...b, title })} placeholder="Section title, e.g. Recent work" />
          <ListFields
            brandId={brandId}
            items={b.items}
            onChange={(items) => onChange({ ...b, items })}
            empty={() => ({ title: "", description: "", url: "" })}
            addLabel="Add project"
            fields={[
              { key: "title", label: "Project" },
              { key: "url", label: "Link", placeholder: "https://…" },
              { key: "imageUrl", label: "Image", kind: "image", wide: true },
              { key: "description", label: "Description", kind: "textarea" },
            ]}
          />
        </div>
      );
    case "faq":
      return (
        <div className="space-y-3">
          <TitleInput value={b.title} onChange={(title) => onChange({ ...b, title })} placeholder="Section title, e.g. FAQ" />
          <ListFields
            brandId={brandId}
            items={b.items}
            onChange={(items) => onChange({ ...b, items })}
            empty={() => ({ question: "", answer: "" })}
            addLabel="Add question"
            fields={[
              { key: "question", label: "Question", wide: true },
              { key: "answer", label: "Answer", kind: "textarea" },
            ]}
          />
        </div>
      );
    case "divider":
      return <hr className="my-2 border-dashed border-zinc-300" />;
  }
}
