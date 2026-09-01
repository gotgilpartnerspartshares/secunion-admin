import { NextResponse } from "next/server";
import { listPushHistory } from "@/lib/pushHistory";

// proxy.ts matcher "/api/push/:path*" already gates this behind the admin session cookie.
export async function GET() {
  try {
    const items = await listPushHistory();
    return NextResponse.json({ ok: true, items });
  } catch (err) {
    const message = err instanceof Error ? err.message : "알 수 없는 오류";
    return NextResponse.json({ error: `이력 조회 실패: ${message}` }, { status: 502 });
  }
}
