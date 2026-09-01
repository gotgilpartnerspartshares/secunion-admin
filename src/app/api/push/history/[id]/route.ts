import { NextResponse } from "next/server";
import { deletePushHistory } from "@/lib/pushHistory";

// proxy.ts matcher "/api/push/:path*" already gates this behind the admin session cookie.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await deletePushHistory(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "알 수 없는 오류";
    return NextResponse.json({ error: `삭제 실패: ${message}` }, { status: 502 });
  }
}
