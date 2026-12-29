"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { TextInput } from "@astryxdesign/core/TextInput";
import { logIn } from "@/app/admin/actions";

export function LoginForm({ ready }: { ready: boolean }) {
  const [password, setPassword] = useState("");
  const [result, submit, busy] = useActionState(logIn, {});
  return (
    <main className="login">
      <Image src="/brand/noir.webp" alt="NOIR Fresh Juices" width={440} height={270} priority />
      <Heading level={1}>Sign in to the admin</Heading>
      {ready ? (
        <form action={submit}>
          <TextInput
            type="password" label="Password" htmlName="password" autoComplete="current-password" size="lg" hasAutoFocus
            value={password} onChange={setPassword}
            status={result.error ? { type: "error", message: result.error } : undefined}
          />
          <Button type="submit" variant="primary" size="lg" label="Sign in" isLoading={busy} />
        </form>
      ) : (
        <Banner
          status="warning" title="No password has been set"
          description="Add ADMIN_PASSWORD and SESSION_SECRET to the site's environment settings, then restart it."
        />
      )}
    </main>
  );
}
