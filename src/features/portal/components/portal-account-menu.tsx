"use client";

import { LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { Avatar, Dropdown, dropdownItemClass } from "@/components/ui";
import { portalLogout } from "../auth-actions";

export function PortalAccountMenu({ name, email }: { name: string; email: string | null }) {
  return (
    <Dropdown
      align="end"
      triggerLabel="Account menu"
      trigger={
        <span className="flex items-center gap-2 p-1 sm:pr-2">
          <Avatar name={name} />
          <span className="hidden max-w-40 truncate text-sm font-medium text-zinc-700 sm:block">{name}</span>
        </span>
      }
    >
      {(close) => (
        <>
          <div className="px-2.5 py-2">
            <div className="truncate text-sm font-semibold text-zinc-900">{name}</div>
            {email && <div className="truncate text-xs text-zinc-500">{email}</div>}
          </div>
          <div className="my-1.5 h-px bg-zinc-100" />
          <Link href="/portal/account" role="menuitem" className={dropdownItemClass} onClick={close}>
            <UserRound className="size-4 text-zinc-400" /> Account & password
          </Link>
          <form action={portalLogout}>
            <button role="menuitem" className={`${dropdownItemClass} text-rose-600 hover:bg-rose-50 hover:text-rose-700`}>
              <LogOut className="size-4" /> Sign out
            </button>
          </form>
        </>
      )}
    </Dropdown>
  );
}
