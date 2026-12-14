import { type Block, newBlockId } from "./blocks";

/** Built-in outline offered when a brand has no templates of its own yet. */
export function starterBlocks(): Block[] {
  const id = newBlockId;
  return [
    { id: id(), type: "heading", eyebrow: "Overview", text: "Understanding your goals" },
    {
      id: id(),
      type: "text",
      body: "Hi {{client.name}},\n\nThank you for the opportunity. Based on our conversation, here is how {{brand.name}} would approach **{{proposal.title}}**.\n\n- What you want to achieve\n- What success looks like\n- What we need from you",
    },
    { id: id(), type: "video", url: "", caption: "A short walkthrough of our plan" },
    { id: id(), type: "heading", eyebrow: "Scope", text: "What we will deliver" },
    { id: id(), type: "text", body: "1. Discovery and planning\n2. Design\n3. Development\n4. Launch and handover" },
    {
      id: id(),
      type: "timeline",
      title: "Timeline",
      items: [
        { phase: "Discovery", duration: "Week 1", details: "Kick-off call, requirements, sitemap" },
        { phase: "Design", duration: "Weeks 2-3", details: "Wireframes and visual design, two rounds of changes" },
        { phase: "Build", duration: "Weeks 4-6", details: "Development, content entry, testing" },
        { phase: "Launch", duration: "Week 7", details: "Go live, training, handover" },
      ],
    },
    { id: id(), type: "team", title: "Your team", members: [{ name: "Project lead", role: "Your main point of contact" }] },
    { id: id(), type: "portfolio", title: "Recent work", items: [{ title: "Project name", description: "What we did and the result", url: "" }] },
    {
      id: id(),
      type: "faq",
      title: "Frequently asked questions",
      items: [
        { question: "How do payments work?", answer: "50% to start, 50% on launch. You can pay online with bKash, card or bank transfer." },
        { question: "What happens after launch?", answer: "We offer monthly maintenance plans that cover updates, backups and small changes." },
      ],
    },
  ];
}
