"use client";

import { useCallback, useEffect, useState } from "react";

type Category = "notice" | "emergency" | "general";

// 클라이언트 PushMessagingService.channelIdFor()의 매핑과 반드시 일치해야 한다.
const CATEGORY_LABEL: Record<Category, string> = {
  notice: "조합공지 (notice)",
  emergency: "긴급공지 (emergency)",
  general: "일반 (general)",
};

type SendResult =
  | { ok: true; messageId: string; msgId: string; topic: string; category: string }
  | { ok: false; error: string };

interface HistoryEntry {
  id: string;
  category: Category;
  title: string;
  body: string;
  url: string | null;
  topic: string;
  testOnly: boolean;
  msgId: string;
  messageId: string;
  sentAt: string;
}

function formatSentAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}

export function PushConsole() {
  const [category, setCategory] = useState<Category>("notice");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("");
  const [testOnly, setTestOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SendResult | null>(null);

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // 첫 setState 이전에 await가 와야 한다 (react-hooks/set-state-in-effect) — 마운트 시
  // useEffect가 이 함수를 그대로 호출하므로, historyLoading의 초기값(true)에 기대고
  // 여기서는 동기적으로 setState를 하지 않는다. 새로고침 버튼 클릭 시에도 그대로 재사용.
  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/push/history");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "이력을 불러오지 못했습니다.");
      setHistory(data.items);
      setHistoryError(null);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "이력을 불러오지 못했습니다.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    // fetchHistory only ever sets state after its first `await` (never synchronously),
    // but this rule's static analysis flags any indirect call regardless of timing —
    // this is the standard react.dev "fetch on mount" pattern.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchHistory();
  }, [fetchHistory]);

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
    fetchHistory();
  }

  function handleReuse(entry: HistoryEntry) {
    setCategory(entry.category);
    setTitle(entry.title);
    setBody(entry.body);
    setUrl(entry.url ?? "");
    setTestOnly(entry.testOnly);
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/push/history/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "삭제 실패");
      }
      setHistory((prev) => prev.filter((h) => h.id !== id));
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "삭제 실패");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-8">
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

      <div className="space-y-3 border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">발송 이력</h2>
          <button
            type="button"
            onClick={fetchHistory}
            className="text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            새로고침
          </button>
        </div>

        {historyError && (
          <p className="text-sm text-red-600 dark:text-red-400">{historyError}</p>
        )}

        {historyLoading ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">불러오는 중...</p>
        ) : history.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">아직 발송 이력이 없습니다.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {history.map((entry) => (
              <li key={entry.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span
                      className={`rounded px-1.5 py-0.5 font-medium ${
                        entry.category === "emergency"
                          ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                          : entry.category === "notice"
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                            : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {CATEGORY_LABEL[entry.category]}
                    </span>
                    {entry.testOnly && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                        테스트
                      </span>
                    )}
                    <span>{formatSentAt(entry.sentAt)}</span>
                  </div>
                  <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-50">
                    {entry.title}
                  </p>
                  <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                    {entry.body}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleReuse(entry)}
                    className="rounded-md border border-zinc-300 px-2.5 py-1 text-xs text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    재사용
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    disabled={deletingId === entry.id}
                    className="rounded-md border border-zinc-300 px-2.5 py-1 text-xs text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:border-zinc-700 dark:text-red-400 dark:hover:bg-red-950"
                  >
                    {deletingId === entry.id ? "삭제 중" : "삭제"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
