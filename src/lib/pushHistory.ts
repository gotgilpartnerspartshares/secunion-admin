import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase-admin";

const COLLECTION = "pushHistory";
const HISTORY_LIMIT = 50;

export type PushCategory = "notice" | "emergency" | "general";

export interface PushHistoryEntry {
  id: string;
  category: PushCategory;
  title: string;
  body: string;
  url: string | null;
  topic: string;
  testOnly: boolean;
  msgId: string;
  messageId: string;
  sentAt: string; // ISO 8601
}

interface NewPushHistoryEntry {
  category: PushCategory;
  title: string;
  body: string;
  url: string | null;
  topic: string;
  testOnly: boolean;
  msgId: string;
  messageId: string;
}

/** Fire-and-log after a successful FCM send. Never throws — a history write
 * failing must not make the caller think the push itself failed to send. */
export async function recordPushHistory(entry: NewPushHistoryEntry): Promise<void> {
  try {
    await getAdminFirestore()
      .collection(COLLECTION)
      .add({ ...entry, sentAt: FieldValue.serverTimestamp() });
  } catch (err) {
    console.error("recordPushHistory failed", err);
  }
}

/** Most recent sends first, capped at HISTORY_LIMIT — admin can review/reuse past sends. */
export async function listPushHistory(): Promise<PushHistoryEntry[]> {
  const snap = await getAdminFirestore()
    .collection(COLLECTION)
    .orderBy("sentAt", "desc")
    .limit(HISTORY_LIMIT)
    .get();

  return snap.docs.map((doc) => {
    const data = doc.data();
    const sentAt = data.sentAt instanceof Timestamp ? data.sentAt.toDate().toISOString() : null;
    return {
      id: doc.id,
      category: data.category,
      title: data.title,
      body: data.body,
      url: data.url ?? null,
      topic: data.topic,
      testOnly: !!data.testOnly,
      msgId: data.msgId,
      messageId: data.messageId,
      sentAt: sentAt ?? new Date(0).toISOString(),
    } satisfies PushHistoryEntry;
  });
}

export async function deletePushHistory(id: string): Promise<void> {
  await getAdminFirestore().collection(COLLECTION).doc(id).delete();
}
