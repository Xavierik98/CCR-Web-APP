"use client";

import { Recover } from "./recover";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <Recover error={error} reset={reset} full />;
}
