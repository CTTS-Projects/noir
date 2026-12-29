"use client";

import { useState, useTransition } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Riffle } from "@lucasmarkes/hairline/react";
import { setReview } from "@/app/admin/actions";
import { dayAndTime, type ReviewRow } from "@/lib/admin";

const TABS = [
  { value: "new", label: "Waiting" },
  { value: "published", label: "On the website" },
  { value: "hidden", label: "Not shown" },
];

export function ReviewsPage({ reviews }: { reviews: ReviewRow[] }) {
  const [tab, setTab] = useState("new");
  const [error, setError] = useState<string>();
  const list = reviews.filter((r) => r.status === tab);
  return (
    <>
      <header className="page-head">
        <Heading level={1}>Reviews</Heading>
        <p className="note">Nothing appears on the website until you publish it here.</p>
      </header>
      {error && <Banner status="error" title={error} isDismissable onDismiss={() => setError(undefined)} />}

      {reviews.length === 0 ? (
        <section className="panel empty">
          <Riffle aria-hidden="true" />
          <EmptyState headingLevel={2} title="No reviews yet" description="Customers write them at the bottom of the website. They land here first." />
        </section>
      ) : (
        <section className="panel">
          <div className="filters">
            <div className="tabs"><SegmentedControl label="Show reviews" value={tab} onChange={setTab}>
              {TABS.map((t) => <SegmentedControlItem key={t.value} value={t.value} label={`${t.label} (${reviews.filter((r) => r.status === t.value).length})`} />)}
            </SegmentedControl></div>
          </div>
          {list.length ? (
            <ul className="review-rows">{list.map((r) => <Review key={r.id} review={r} onError={setError} />)}</ul>
          ) : (
            <EmptyState isCompact headingLevel={2} title={tab === "new" ? "Nothing waiting" : "Nothing here yet"} />
          )}
        </section>
      )}
    </>
  );
}

function Review({ review: r, onError }: { review: ReviewRow; onError: (e?: string) => void }) {
  const [busy, start] = useTransition();
  const save = (show: boolean) => start(async () => onError((await setReview(r.id, show)).error));
  return (
    <li>
      <div className="review-meta">
        <strong>{r.rating} of 5</strong>
        <span>{r.name}</span>
        <span className="note">About {r.about}. {dayAndTime(r.at)}</span>
      </div>
      <p>{r.body}</p>
      <div className="review-do">
        {!r.canPublish && <Badge variant="neutral" label="Asked to stay private" />}
        {r.canPublish && r.status !== "published" && <Button variant="primary" label="Publish" isLoading={busy} onClick={() => save(true)} aria-label={`Publish the review from ${r.name}`} />}
        {r.status !== "hidden" && (
          <Button
            variant="secondary" isLoading={busy} onClick={() => save(false)}
            label={r.status === "published" ? "Take off the website" : r.canPublish ? "Don't publish" : "Mark as read"}
          />
        )}
      </div>
    </li>
  );
}
