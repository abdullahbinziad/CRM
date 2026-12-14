import { CalendarRange, CircleHelp, Heading, Image as ImageIcon, LayoutGrid, Minus, Pilcrow, Users, Video } from "lucide-react";
import type { BlockType } from "../../blocks";

export const blockIcons: Record<BlockType, typeof Heading> = {
  heading: Heading,
  text: Pilcrow,
  image: ImageIcon,
  video: Video,
  timeline: CalendarRange,
  team: Users,
  portfolio: LayoutGrid,
  faq: CircleHelp,
  divider: Minus,
};
