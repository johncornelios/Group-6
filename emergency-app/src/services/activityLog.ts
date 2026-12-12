import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase"; // <- adjust path

const KEY = "activity_log_queue";
const MAX_QUEUE = 200;

export type ActivityEntry = {
  user_name: string | null;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
};

export type ActivityRow = ActivityEntry & { id: string };

let currentUser: string | null = null;
export function setActivityUser(name: string | null) {
  currentUser = name;
}

// Serializes queue writes so they never overwrite each other
let chain: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => undefined);
  return run;
}

async function readQueue(): Promise<ActivityEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// Fire and forget: call it without await. It never throws.
export async function logActivity(
  action: string,
  details: Record<string, unknown> = {}
): Promise<void> {
  const entry: ActivityEntry = {
    user_name: currentUser,
    action,
    details,
    created_at: new Date().toISOString(),
  };

  try {
    const { error } = await supabase.from("activity_logs").insert(entry);
    if (error) throw new Error(error.message);
  } catch {
    // offline or failed: keep it on the phone for later
    await locked(async () => {
      const queue = await readQueue();
      queue.push(entry);
      await AsyncStorage.setItem(KEY, JSON.stringify(queue.slice(-MAX_QUEUE)));
    }).catch(() => undefined);
  }
}

// Uploads the logs that were saved on the phone
export async function flushActivityQueue(): Promise<void> {
  await locked(async () => {
    const queue = await readQueue();
    if (queue.length === 0) return;
    const { error } = await supabase.from("activity_logs").insert(queue);
    if (!error) await AsyncStorage.removeItem(KEY);
  }).catch(() => undefined);
}

export async function getActivityLogs(limit = 50): Promise<ActivityRow[]> {
  const { data, error } = await supabase
    .from("activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as ActivityRow[];
}