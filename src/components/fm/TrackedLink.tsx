"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import {
  recordFMEventBreadcrumb,
  type FMEventBreadcrumbName,
} from "../../lib/fm-event-breadcrumbs";

type LinkProps = ComponentProps<typeof Link>;

type TrackedLinkProps = Omit<LinkProps, "children" | "href" | "onClick"> & {
  children: ReactNode;
  detail?: string;
  event: FMEventBreadcrumbName;
  href: LinkProps["href"];
};

export default function TrackedLink({
  children,
  detail,
  event,
  href,
  ...props
}: TrackedLinkProps) {
  return (
    <Link
      {...props}
      href={href}
      onClick={() => {
        recordFMEventBreadcrumb(event, detail);
      }}
    >
      {children}
    </Link>
  );
}
