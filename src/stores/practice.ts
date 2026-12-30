"use client";
import { create } from "zustand";
export const practiceKey = "mim.practice.v1";
type Result = "pass" | "retry" | "hint" | "solution" | "review" | "submit" | "self";
export type Entry = {
  key: string;
  variant: number;
  part: number;
  attempts: number;
  first?: "pass" | "retry" | "submit";
  hint: boolean;
  seen: boolean;
  review: boolean;
  verified?: boolean;
  independent?: boolean;
  self?: boolean;
};
type Records = Record<string, Entry>;
export const recordId = (key: string, v: number, i: number) => [key, 1, v, i].join("/");
export function update(records: Records, key: string, v: number, i: number, event: Result) {
  const id = recordId(key, v, i);
  const e: Entry = { ...(records[id] || { key, variant: v, part: i, attempts: 0, hint: false, seen: false, review: false }) };
  if (event === "review") e.review = !e.review;
  else if (event === "hint") e.hint = true;
  else if (event === "solution") e.seen = true;
  else if (event === "self") e.self = true;
  else {
    e.first ??= event;
    e.attempts++;
    if (event === "pass") {
      if (!e.verified) e.independent = !e.hint && !e.seen;
      e.verified = true;
    }
    if (event === "retry") e.review = true;
  }
  return { ...records, [id]: e };
}
export function readPractice() {
  try {
    const { records, last } = JSON.parse(localStorage.getItem(practiceKey) || '{"records":{}}');
    if (!records || typeof records !== "object" || Object.values(records).some((e) => !e || typeof (e as Entry).key !== "string"))
      throw Error();
    return { records: records as Records, last: typeof last === "string" ? last : "", offline: false };
  } catch {
    return { records: {}, last: "", offline: true };
  }
}
type State = {
  records: Records;
  last: string;
  offline: boolean;
  log: (key: string, v: number, i: number, event: Result) => void;
  clear: () => void;
};
export const usePractice = create<State>((set, get) => {
  function write(records: Records, last: string) {
    try {
      if (last) localStorage.setItem(practiceKey, JSON.stringify({ records, last }));
      else localStorage.removeItem(practiceKey);
      set({ records, last, offline: false });
    } catch {
      set({ records, last, offline: true });
    }
  }
  return {
    ...readPractice(),
    log: (key, v, i, event) => write(update(get().records, key, v, i, event), recordId(key, v, i)),
    clear: () => write({}, ""),
  };
});
