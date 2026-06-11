"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { User, LogOut, Wallet, LayoutDashboard } from "lucide-react";

export function NavUser({ name, image }: { name: string; image?: string | null }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button className="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm hover:bg-surface-hover cursor-pointer">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="h-6 w-6 rounded-full" />
          ) : (
            <User className="h-4 w-4 text-muted" />
          )}
          <span className="max-w-28 truncate">{name}</span>
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-44 rounded-lg border border-border bg-surface p-1 shadow-xl"
        >
          <Item href="/portfolio" icon={<LayoutDashboard className="h-4 w-4" />}>
            Portfolio
          </Item>
          <Item href="/portfolio?tab=wallet" icon={<Wallet className="h-4 w-4" />}>
            Deposit / Withdraw
          </Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            onSelect={() => signOut({ callbackUrl: "/" })}
            className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-negative outline-none hover:bg-surface-hover"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function Item({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <DropdownMenu.Item asChild>
      <Link
        href={href}
        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm outline-none hover:bg-surface-hover"
      >
        {icon}
        {children}
      </Link>
    </DropdownMenu.Item>
  );
}
