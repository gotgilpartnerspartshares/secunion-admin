"use client";

import { useState } from "react";

type Category = "notice" | "emergency" | "general";

// 클라이언트 PushMessagingService.channelIdFor()의 매핑과 반드시 일치해야 한다.
const CATEGORY_LABEL: Record<Category, string> = {
  notice: "조합공지 (notice)",
  emergency: "긴급공지 (emergency)",
  general: "일반 (general)",
};

type Result =
  | { ok: true; messageId: string; msgId: string; topic: string; category: string }
  | { ok: false; error: string };

export function PushForm() {
  const [category, setCategory] = useState<Category>("notice");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("");
  const [testOnly, setTestOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    const res = await fetch("/api/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, title, body, url, testOnly }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setResult({ ok: false, error: data.error ?? "발송 실패" });
      return;
    }
    setResult({ ok: true, ...data });
    setTitle("");
    setBody("");
    setUrl("");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          알림 채널
        </label>
        <div className="flex gap-2">
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                category === c
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-50 dark:bg-zinc-50 dark:text-zinc-900"
                  : "border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              {CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="title" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          제목
        </label>
        <input
          id="title"
          required
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="[조합공지] 임시총회 투표 결과 안내"
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-50"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="body" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          본문
        </label>
        <textarea
          id="body"
          required
          maxLength={500}
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="조합원 투표 결과를 공지합니다. 자세한 내용을 확인해 주세요."
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-50"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="url" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          딥링크 URL (선택)
        </label>
        <input
          id="url"
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://secunion.co.kr/bbs/board.php?bo_table=B05&wr_id=451"
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-50"
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
        <input
          type="checkbox"
          checked={testOnly}
          onChange={(e) => setTestOnly(e.target.checked)}
          className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
        />
        테스트 발송 (디버그 빌드 앱에만 도달, notice_debug 토픽)
      </label>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        {loading ? "발송 중..." : testOnly ? "테스트 발송" : "전체 조합원에게 발송"}
      </button>

      {result && (
        <div
          className={`rounded-md border p-3 text-sm ${
            result.ok
              ? "border-green-300 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-950 dark:text-green-300"
              : "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
          }`}
        >
          {result.ok ? (
            <>
              발송 완료. topic={result.topic}, category={result.category}, msg_id={result.msgId}
              <br />
              FCM messageId: {result.messageId}
            </>
          ) : (
            result.error
          )}
        </div>
      )}
    </form>
  );
}
