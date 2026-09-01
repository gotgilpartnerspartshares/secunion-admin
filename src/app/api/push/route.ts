import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminMessaging } from "@/lib/firebase-admin";
import { recordPushHistory } from "@/lib/pushHistory";

/**
 * 클라이언트(PushMessagingService.kt)와 반드시 일치해야 하는 계약:
 * - FCM 토픽은 "notice"(운영) / "notice_debug"(디버그 빌드 테스트) 단 하나뿐이다.
 *   category는 토픽이 아니라 로컬 알림 채널 선택용 데이터일 뿐이다 (FR-305, FR-309).
 * - data-only 메시지만 보낸다. 최상위 `notification` 필드를 넣으면 앱이 백그라운드일 때
 *   시스템이 직접 알림을 띄우면서 PushMessagingService.onMessageReceived가 호출되지 않아
 *   딥링크(FR-304)·중복방지(FR-308)·긴급 우선순위가 전부 무시된다.
 */
const pushSchema = z.object({
  category: z.enum(["notice", "emergency", "general"]),
  title: z.string().min(1).max(80),
  body: z.string().min(1).max(500),
  url: z.string().url().optional().or(z.literal("")),
  testOnly: z.boolean().optional().default(false),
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

  const { category, title, body, url, testOnly } = parsed.data;
  const topic = testOnly ? "notice_debug" : "notice";
  const msgId = buildMsgId();

  try {
    const messageId = await getAdminMessaging().send({
      topic,
      data: {
        title,
        body,
        category,
        msg_id: msgId,
        ...(url ? { url } : {}),
      },
      android: { priority: "high" },
    });

    // 이력 기록 실패는 발송 성공 응답을 막지 않는다 — recordPushHistory 내부에서 흡수.
    await recordPushHistory({
      category,
      title,
      body,
      url: url || null,
      topic,
      testOnly,
      msgId,
      messageId,
    });

    return NextResponse.json({ ok: true, messageId, msgId, topic, category });
  } catch (err) {
    const message = err instanceof Error ? err.message : "알 수 없는 오류";
    return NextResponse.json({ error: `발송 실패: ${message}` }, { status: 502 });
  }
}
