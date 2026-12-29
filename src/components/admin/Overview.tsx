"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Plot } from "@lucasmarkes/hairline/react";
import { count, number, RANGES, type Range } from "@/lib/admin";
import type { Overview } from "@/server/analytics";
import { Bars, DayChart } from "./charts";

function change(now: number, before: number, range: Range) {
  if (!before) return null;
  const by = Math.round(((now - before) / before) * 100);
  const than = `the ${range} days before`;
  return by === 0 ? `Same as ${than}` : `${by > 0 ? "Up" : "Down"} ${number(Math.abs(by))}% on ${than}`;
}

export function OverviewPage({ range, data }: { range: Range; data: Overview }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const { now, before } = data;

  const stats: { label: string; value: string; note: string | null }[] = [
    { label: "Visitors", value: number(now.visitors), note: change(now.visitors, before.visitors, range) },
    { label: "Orders started", value: number(now.orders), note: change(now.orders, before.orders, range) },
    { label: "Bottles asked for", value: number(now.bottles), note: change(now.bottles, before.bottles, range) },
    {
      label: "Visitors who order",
      value: now.visitors ? `${((now.buyers / now.visitors) * 100).toFixed(1).replace(/\.0$/, "")}%` : "None yet",
      note: now.visitors ? `${number(now.buyers)} of ${number(now.visitors)}` : null,
    },
    {
      label: "Average rating",
      value: now.rating === null ? "None yet" : `${now.rating.toFixed(1)} of 5`,
      note: now.ratings ? `From ${count(now.ratings, "review")}` : null,
    },
  ];

  return (
    <>
      <header className="page-head">
        <Heading level={1}>Overview</Heading>
        <SegmentedControl label="Date range" value={String(range)} onChange={(v) => start(() => router.push(`/admin?days=${v}`, { scroll: false }))}>
          {RANGES.map((r) => <SegmentedControlItem key={r} value={String(r)} label={`${r} days`} />)}
        </SegmentedControl>
      </header>

      <div className="overview" data-busy={busy || undefined}>
        <dl className="stats">
          {stats.map((s) => (
            <div key={s.label}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
              {s.note && <dd className="note">{s.note}</dd>}
            </div>
          ))}
        </dl>

        {now.visitors ? (
          <DayChart title="Visitors per day" days={data.days} unit="visitor" />
        ) : (
          <section className="panel empty">
            <Plot aria-hidden="true" />
            <EmptyState headingLevel={2} title={`No visitors in the last ${range} days`} description="Numbers appear here as soon as someone opens the website." />
          </section>
        )}

        <div className="pair">
          <Bars title="How far visitors get" note="The share of visitors who saw each part of the page." items={data.reach} of={now.visitors} empty="No visitors in this period." />
          <Bars title="Bottles by blend" note="From orders started on the website." items={data.blends} empty="No bottles ordered in this period." />
        </div>
        <div className="trio">
          <Bars title="Where they came from" items={data.referrers} empty="No visitors in this period." />
          <Bars title="Devices" items={data.devices} empty="No visitors in this period." />
          <Bars title="Wellness goals" note="Only from customers who chose to share them." items={data.goals} empty="No goals shared in this period." />
        </div>

        <section className="how">
          <h2>How this is counted</h2>
          <p>
            A visitor is one browser tab, counted without cookies. An order is counted when a customer taps the WhatsApp button with bottles picked,
            so match the order ref to your chats to see which ones were sent. {count(data.chats, "visitor")} opened WhatsApp from the website in this
            period. Days run on Lagos time.
          </p>
        </section>
      </div>
    </>
  );
}
