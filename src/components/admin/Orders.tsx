"use client";

import { useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { pixel, proportional, Table } from "@astryxdesign/core/Table";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Slow } from "@lucasmarkes/hairline/react";
import { setOrderStatus } from "@/app/admin/actions";
import { count, dayAndTime, number, ORDER_STATUS, type OrderRow } from "@/lib/admin";

const PAGE = 25;

export function OrdersPage({ orders }: { orders: OrderRow[] }) {
  const [show, setShow] = useState("all");
  const [find, setFind] = useState("");
  const [error, setError] = useState<string>();
  const [upTo, setUpTo] = useState(PAGE);
  const wanted = find.trim().toUpperCase();
  const list = orders.filter((o) => (show === "all" || o.status === show) && (!wanted || o.ref.includes(wanted)));
  const page = list.slice(0, upTo);

  const asked = (o: OrderRow) => (
    <div className="asked">
      {o.kind === "event" ? <span>Group order, {o.occasion?.toLowerCase() ?? "occasion not given"}</span> : o.items.map((i) => <span key={i.name}>{i.qty} x {i.name}</span>)}
      {o.hasProfile && <Badge variant="yellow" label="Wellness profile in chat" />}
    </div>
  );
  const status = (o: OrderRow, width: number | string) => (
    <Selector
      label={`Status of ${o.ref}`} isLabelHidden width={width} value={o.status}
      options={ORDER_STATUS.map((s) => ({ ...s }))}
      changeAction={async (v) => { if (v) setError((await setOrderStatus(o.ref, v)).error); }}
    />
  );

  return (
    <>
      <header className="page-head">
        <Heading level={1}>Orders</Heading>
        <p className="note">
          Each order ref is at the end of the customer's WhatsApp message. Names, delivery areas and health details are only in the chat.
        </p>
      </header>
      {error && <Banner status="error" title={error} isDismissable onDismiss={() => setError(undefined)} />}

      {orders.length === 0 ? (
        <section className="panel empty">
          <Slow aria-hidden="true" />
          <EmptyState headingLevel={2} title="No orders yet" description="An order is listed here when a customer picks bottles and taps the WhatsApp button." />
        </section>
      ) : (
        <section className="panel">
          <div className="filters">
            <div className="tabs"><SegmentedControl label="Show orders" value={show} onChange={(v) => { setShow(v); setUpTo(PAGE); }}>
              {[{ value: "all", label: "All" }, ...ORDER_STATUS].map((s) => <SegmentedControlItem key={s.value} value={s.value} label={s.label} />)}
            </SegmentedControl></div>
            <TextInput type="search" label="Find an order ref" isLabelHidden placeholder="Find a ref, like 7KQ2M" value={find} onChange={setFind} />
          </div>
          {list.length === 0 ? (
            <EmptyState isCompact headingLevel={2} title="No orders match" description="Try another status or ref." />
          ) : (
            <>
              <div className="wide-only">
                <Table
                  data={page} idKey="ref" density="spacious" verticalAlign="top"
                  columns={[
                    { key: "ref", header: "Order ref", renderCell: (o: OrderRow) => <span className="ref">{o.ref}</span> },
                    { key: "at", header: "Started", renderCell: (o: OrderRow) => dayAndTime(o.at) },
                    { key: "items", header: "Asked for", width: proportional(1.5), renderCell: asked },
                    { key: "bottles", header: "Bottles", align: "end", renderCell: (o: OrderRow) => number(o.bottles) },
                    { key: "status", header: "Status", width: pixel(192), renderCell: (o: OrderRow) => status(o, 168) },
                  ]}
                />
              </div>
              <ul className="order-rows">
                {page.map((o) => (
                  <li key={o.ref}>
                    <div className="split"><span className="ref">{o.ref}</span><span className="note">{dayAndTime(o.at)}</span></div>
                    {asked(o)}
                    <div className="split"><span>{count(o.bottles, "bottle")}</span>{status(o, 160)}</div>
                  </li>
                ))}
              </ul>
              {list.length > page.length && (
                <div className="more"><Button label={`Show ${Math.min(PAGE, list.length - page.length)} more`} onClick={() => setUpTo(upTo + PAGE)} /></div>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}
