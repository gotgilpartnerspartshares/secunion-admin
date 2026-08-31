"use client";

import { useState } from "react";

type Topic = "notice" | "urgent" | "general";

const TOPIC_LABEL: Record<Topic, string> = {
  notice: "공지 (notice)",
  urgent: "긴급 (urgent)",
  general: "일반 (general)",
};

type Result =
  | { ok: true; messageId: string; msgId: string; topic: string }
  | { ok: false; error: string };

export function PushForm() {
  const [topic, setTopic] = useState<Topic>("notice");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    const res = await fetch("/api/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, title, body, url }),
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
          발송 대상 토픽
        </label>
        <div className="flex gap-2">
          {(Object.keys(TOPIC_LABEL) as Topic[]).map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setTopic(t)}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                topic === t
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-50 dark:bg-zinc-50 dark:text-zinc-900"
                  : "border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              {TOPIC_LABEL[t]}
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

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        {loading ? "발송 중..." : "푸시 발송"}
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
              발송 완료. topic={result.topic}, msg_id={result.msgId}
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
