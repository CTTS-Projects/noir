"use client";

import Image from "next/image";
import { useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Heading } from "@astryxdesign/core/Heading";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Switch } from "@astryxdesign/core/Switch";
import { setAvailable, setPrice } from "@/app/admin/actions";

type Row = { slug: string; name: string; line: string; available: boolean; priceNgn: number | null };

export function BlendsPage({ blends }: { blends: Row[] }) {
  const [error, setError] = useState<string>();
  return (
    <>
      <header className="page-head">
        <Heading level={1}>Blends and prices</Heading>
        <p className="note">
          Changes show on the website straight away. While a blend has no price, the website says the price is confirmed in the chat.
        </p>
      </header>
      {error && <Banner status="error" title={error} isDismissable onDismiss={() => setError(undefined)} />}
      <section className="panel">
        <ul className="blend-rows">
          {blends.map((b) => (
            <li key={b.slug} data-off={!b.available || undefined}>
              <Image src={`/bottles/${b.slug}.webp`} alt="" width={116} height={120} />
              <div>
                <h2>{b.name}</h2>
                <p className="note">{b.line}</p>
              </div>
              <NumberInput
                label="Price per bottle" labelTooltip="In naira, for one 250ml bottle" placeholder="Not set" units="₦" hasClear isIntegerOnly min={1} width={176}
                value={b.priceNgn} onChange={() => {}}
                changeAction={async (v) => setError((await setPrice(b.slug, v)).error)}
              />
              <Switch
                label="On sale" value={b.available}
                changeAction={async (on) => setError((await setAvailable(b.slug, on)).error)}
              />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
