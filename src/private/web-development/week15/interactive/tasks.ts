export interface Task {
  id: number;
  title: string;
  minutes: number;
  done: boolean;
  note?: string;
}
export type Filter = "all" | "open" | "done";
export function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}
export function describe(value: string | number): string {
  if (typeof value === "number") return `${value.toFixed(1)} minutes`;
  return value.trim().toUpperCase();
}
export function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return "id" in value && typeof value.id === "number" && Number.isSafeInteger(value.id) && value.id > 0 &&
    "title" in value && typeof value.title === "string" && value.title.trim().length > 0 && value.title.length <= 80 &&
    "minutes" in value && typeof value.minutes === "number" && Number.isInteger(value.minutes) && value.minutes >= 0 && value.minutes <= 1440 &&
    "done" in value && typeof value.done === "boolean" && (!("note" in value) || typeof value.note === "string");
}
export function parseTasks(text: string): Task[] {
  if (text.length > 100000) throw new RangeError("JSON exceeds classroom limit");
  const raw: unknown = JSON.parse(text);
  if (!Array.isArray(raw) || raw.length > 100) throw new TypeError("Expected at most 100 tasks in an array");
  const ids = new Set<number>();
  const result: Task[] = [];
  for (const item of raw) {
    const value: unknown = item;
    if (!isTask(value)) throw new TypeError("Invalid task record");
    if (ids.has(value.id)) throw new TypeError("Duplicate task ID");
    ids.add(value.id);
    result.push({id:value.id, title:value.title, minutes:value.minutes, done:value.done,
      ...(value.note === undefined ? {} : {note:value.note})});
  }
  return result;
}
export function filterTasks(tasks: readonly Task[], filter: Filter): Task[] {
  return tasks.filter(t => filter === "all" || t.done === (filter === "done"));
}
export function byDuration(tasks: readonly Task[]): Task[] {
  return [...tasks].sort((a,b) => a.minutes - b.minutes);
}
export function summarize(tasks: readonly Task[]) {
  const completed = tasks.filter(t=>t.done).length;
  return {total:tasks.length, completed, remaining:tasks.length-completed,
    totalMinutes:tasks.reduce((sum,t)=>sum+t.minutes,0)};
}
