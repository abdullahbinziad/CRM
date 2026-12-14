import type { ReactNode } from "react";

type Props = {
  /** Left side: workspace switcher. */
  workspace: ReactNode;
  /** Middle: reserved for page search and other tools later. */
  tools?: ReactNode;
  /** Right side: account menu. */
  account: ReactNode;
  /** Opens the sidebar drawer on small screens. */
  menuButton: ReactNode;
};

/** Sticky header above every admin page. */
export function Topbar({ workspace, tools, account, menuButton }: Props) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 md:px-10">
        <div className="md:hidden">{menuButton}</div>
        {workspace}
        <div className="flex min-w-0 flex-1 justify-center">{tools}</div>
        {account}
      </div>
    </header>
  );
}
