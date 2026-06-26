import { NextResponse } from "next/server";
import { AuthError } from "./auth";

export function ok(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handle(fn: () => unknown | Promise<unknown>) {
  return Promise.resolve()
    .then(fn)
    .then((data) => ok(data))
    .catch((e: unknown) => {
      if (e instanceof AuthError) return fail(e.message, e.status);
      const msg = e instanceof Error ? e.message : "サーバーエラー";
      return fail(msg, 500);
    });
}
