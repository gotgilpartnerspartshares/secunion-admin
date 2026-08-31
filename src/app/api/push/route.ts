import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminMessaging } from "@/lib/firebase-admin";

// Matches 부록 C 페이로드 규격(안): topic + notification + data + android.notification
const pushSchema = z.object({
  topic: z.enum(["notice", "urgent", "general"]),
  title: z.string().min(1).max(80),
  body: z.string().min(1).max(500),
  url: z.string().url().optional().or(z.literal("")),
});

function buildMsgId() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 8);
  return `${y}${m}${d}-${rand}`;
}

export async function POST(req: Request) {
  const parsed = pushSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "입력값이 올바르지 않습니다.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { topic, title, body, url } = parsed.data;
  const msgId = buildMsgId();

  try {
    const messageId = await getAdminMessaging().send({
      topic,
      notification: { title, body },
      data: {
        ...(url ? { url } : {}),
        category: topic,
        msg_id: msgId,
      },
      android: {
        priority: "high",
        notification: {
          channelId: topic,
          ...(url ? { clickAction: "OPEN_URL" } : {}),
        },
      },
    });

    return NextResponse.json({ ok: true, messageId, msgId, topic });
  } catch (err) {
    const message = err instanceof Error ? err.message : "알 수 없는 오류";
    return NextResponse.json({ error: `발송 실패: ${message}` }, { status: 502 });
  }
}
