"use client";

import { ChevronDown, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { logout } from "@/actions/auth";
import { Avatar, Dropdown, dropdownItemClass } from "@/components/ui";

/** Avatar in the header; opens account links and sign out. */
export function UserMenu({ name, email }: { name: string; email: string }) {
  return (
    <Dropdown
      align="end"
      triggerLabel="Account menu"
      trigger={
        <span className="flex items-center gap-2 p-1 sm:pr-2">
          <Avatar name={name} />
          <span className="hidden max-w-36 truncate text-sm font-medium text-zinc-700 sm:block">{name}</span>
          <ChevronDown className="hidden size-4 text-zinc-400 sm:block" />
        </span>
      }
    >
      {(close) => (
        <>
          <div className="flex items-center gap-3 px-2.5 py-2">
            <Avatar name={name} className="size-9" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-zinc-900">{name}</div>
              <div className="truncate text-xs text-zinc-500">{email}</div>
            </div>
          </div>
          <div className="my-1.5 h-px bg-zinc-100" />
          <Link href="/settings" role="menuitem" className={dropdownItemClass} onClick={close}>
            <Settings className="size-4 text-zinc-400" />
            Settings
          </Link>
          <form action={logout}>
            <button role="menuitem" className={`${dropdownItemClass} text-rose-600 hover:bg-rose-50 hover:text-rose-700`}>
              <LogOut className="size-4" />
              Sign out
            </button>
          </form>
        </>
      )}
    </Dropdown>
  );
}
