"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  nav,
  site,
  isNavGroup,
  type NavGroup,
  type NavLeaf,
} from "@/content/site";
import { Container } from "@/components/container";

function isActiveHref(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

function isGroupActive(pathname: string, group: NavGroup) {
  return (
    isActiveHref(pathname, group.href) ||
    group.children.some((c) => isActiveHref(pathname, c.href))
  );
}

function DesktopNavLeaf({
  item,
  pathname,
}: {
  item: NavLeaf;
  pathname: string;
}) {
  const active = isActiveHref(pathname, item.href);
  return (
    <Link
      href={item.href}
      className={cn(
        "text-sm transition-colors",
        active
          ? "text-brand-accent"
          : "text-brand-text-muted hover:text-brand-text",
      )}
    >
      {item.label}
    </Link>
  );
}

function DesktopNavGroup({
  group,
  pathname,
}: {
  group: NavGroup;
  pathname: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const active = isGroupActive(pathname, group);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
    >
      <div className="inline-flex items-center gap-0.5">
        <Link
          href={group.href}
          className={cn(
            "text-sm transition-colors py-1",
            active
              ? "text-brand-accent"
              : "text-brand-text-muted hover:text-brand-text",
          )}
        >
          {group.label}
        </Link>
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`${open ? "Close" : "Open"} ${group.label} menu`}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "inline-flex items-center justify-center p-1 rounded transition-colors",
            active
              ? "text-brand-accent"
              : "text-brand-text-muted hover:text-brand-text",
          )}
        >
          <ChevronDown
            size={14}
            className={cn(
              "transition-transform",
              open ? "rotate-180" : "rotate-0",
            )}
          />
        </button>
      </div>

      <div
        role="menu"
        hidden={!open}
        className="absolute left-0 top-full pt-2 min-w-56 z-50"
      >
        <div className="rounded-md border border-brand-border bg-brand-surface py-2 shadow-sm">
          {group.children.map((child) => {
            const childActive = isActiveHref(pathname, child.href);
            return (
              <Link
                key={child.href}
                href={child.href}
                role="menuitem"
                tabIndex={open ? 0 : -1}
                onClick={() => setOpen(false)}
                className={cn(
                  "block px-4 py-2 text-sm transition-colors",
                  childActive
                    ? "text-brand-accent"
                    : "text-brand-text hover:bg-brand-bg",
                )}
              >
                {child.label}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MobileNavGroup({
  group,
  pathname,
  onNavigate,
}: {
  group: NavGroup;
  pathname: string;
  onNavigate: () => void;
}) {
  const groupActive = isGroupActive(pathname, group);
  const [expanded, setExpanded] = useState(groupActive);

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between">
        <Link
          href={group.href}
          onClick={onNavigate}
          className={cn(
            "flex-1 rounded-md px-2 py-2 text-base transition-colors",
            groupActive
              ? "text-brand-accent"
              : "text-brand-text hover:bg-brand-surface",
          )}
        >
          {group.label}
        </Link>
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={`${expanded ? "Collapse" : "Expand"} ${group.label}`}
          onClick={() => setExpanded((v) => !v)}
          className="ml-1 inline-flex items-center justify-center p-2 rounded-md text-brand-text-muted hover:bg-brand-surface"
        >
          <ChevronDown
            size={18}
            className={cn(
              "transition-transform",
              expanded ? "rotate-180" : "rotate-0",
            )}
          />
        </button>
      </div>
      {expanded && (
        <div className="flex flex-col pl-3 border-l border-brand-border ml-2 my-1">
          {group.children.map((child) => {
            const childActive = isActiveHref(pathname, child.href);
            return (
              <Link
                key={child.href}
                href={child.href}
                onClick={onNavigate}
                className={cn(
                  "rounded-md px-2 py-2 text-sm transition-colors",
                  childActive
                    ? "text-brand-accent bg-brand-surface"
                    : "text-brand-text-muted hover:text-brand-text hover:bg-brand-surface",
                )}
              >
                {child.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-brand-border bg-brand-bg/85 backdrop-blur supports-[backdrop-filter]:bg-brand-bg/70">
      <Container className="flex h-16 items-center justify-between">
        <Link
          href="/"
          className="text-base font-medium text-brand-text hover:opacity-80"
          onClick={() => setOpen(false)}
        >
          {site.name}
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {nav.map((item) =>
            isNavGroup(item) ? (
              <DesktopNavGroup
                key={item.label}
                group={item}
                pathname={pathname}
              />
            ) : (
              <DesktopNavLeaf
                key={item.href}
                item={item}
                pathname={pathname}
              />
            ),
          )}
        </nav>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="md:hidden inline-flex items-center justify-center rounded-md p-2 text-brand-text hover:bg-brand-surface"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </Container>

      {open && (
        <div className="md:hidden border-t border-brand-border bg-brand-bg">
          <Container className="py-4 flex flex-col gap-1">
            {nav.map((item) =>
              isNavGroup(item) ? (
                <MobileNavGroup
                  key={item.label}
                  group={item}
                  pathname={pathname}
                  onNavigate={() => setOpen(false)}
                />
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "rounded-md px-2 py-2 text-base transition-colors",
                    isActiveHref(pathname, item.href)
                      ? "text-brand-accent bg-brand-surface"
                      : "text-brand-text hover:bg-brand-surface",
                  )}
                >
                  {item.label}
                </Link>
              ),
            )}
          </Container>
        </div>
      )}
    </header>
  );
}
