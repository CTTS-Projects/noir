"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { logOut } from "@/app/admin/actions";

const REFRESH = 60_000;

export function Frame({ waiting, children }: { waiting: { orders: number; reviews: number }; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();

  // The page is often left open on a counter, so keep it current while it is on screen.
  useEffect(() => {
    const id = setInterval(() => document.visibilityState === "visible" && router.refresh(), REFRESH);
    return () => clearInterval(id);
  }, [router]);

  const item = (href: string, label: string, n = 0) => (
    <SideNavItem
      label={label} href={href} isSelected={path === href}
      endContent={n > 0 ? <Badge variant="neutral" label={<>{n}<span className="hidden"> waiting</span></>} /> : undefined}
    />
  );

  return (
    <AppShell
      contentPadding={0} variant="wash" height="auto"
      sideNav={
        <SideNav
          header={
            <SideNavHeading
              heading="NOIR" subheading="Admin" headingHref="/admin"
              icon={<Image src="/icon.png" alt="" width={36} height={36} />}
            />
          }
          footer={
            <div className="nav-foot">
              <Button variant="ghost" label="Open the website" href="/" target="_blank" />
              <form action={logOut}><Button variant="ghost" type="submit" label="Sign out" /></form>
            </div>
          }
        >
          <SideNavSection title="Pages" isHeaderHidden>
            {item("/admin", "Overview")}
            {item("/admin/orders", "Orders", waiting.orders)}
            {item("/admin/reviews", "Reviews", waiting.reviews)}
            {item("/admin/blends", "Blends and prices")}
          </SideNavSection>
        </SideNav>
      }
    >
      <div className="page">{children}</div>
    </AppShell>
  );
}
