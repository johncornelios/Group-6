import AsyncStorage from "@react-native-async-storage/async-storage";
import type { NewEmergencyReport } from "./emergencyReportService";

export type QueuedReport = NewEmergencyReport & { client_id: string };

const KEY = "offline_report_queue";

// Serializes queue writes so enqueue and remove never overwrite each other
let chain: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => undefined);
  return run;
}

export async function getQueue(): Promise<QueuedReport[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// Returns the number of waiting reports
export function enqueueReport(report: NewEmergencyReport): Promise<number> {
  return locked(async () => {
    const queue = await getQueue();
    queue.push({
      ...report,
      client_id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    });
    await AsyncStorage.setItem(KEY, JSON.stringify(queue));
    return queue.length;
  });
}

// Removes only the reports that were synced. Returns how many are still waiting.
export function removeFromQueue(ids: string[]): Promise<number> {
  return locked(async () => {
    const queue = await getQueue();
    const remaining = queue.filter((q) => !ids.includes(q.client_id));
    await AsyncStorage.setItem(KEY, JSON.stringify(remaining));
    return remaining.length;
  });
}