(function(){const exports={};
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.first = first;
exports.describe = describe;
exports.isTask = isTask;
exports.parseTasks = parseTasks;
exports.filterTasks = filterTasks;
exports.byDuration = byDuration;
exports.summarize = summarize;
function first(items) {
    return items[0];
}
function describe(value) {
    if (typeof value === "number")
        return `${value.toFixed(1)} minutes`;
    return value.trim().toUpperCase();
}
function isTask(value) {
    if (typeof value !== "object" || value === null || Array.isArray(value))
        return false;
    return "id" in value && typeof value.id === "number" && Number.isSafeInteger(value.id) && value.id > 0 &&
        "title" in value && typeof value.title === "string" && value.title.trim().length > 0 && value.title.length <= 80 &&
        "minutes" in value && typeof value.minutes === "number" && Number.isInteger(value.minutes) && value.minutes >= 0 && value.minutes <= 1440 &&
        "done" in value && typeof value.done === "boolean" && (!("note" in value) || typeof value.note === "string");
}
function parseTasks(text) {
    if (text.length > 100000)
        throw new RangeError("JSON exceeds classroom limit");
    const raw = JSON.parse(text);
    if (!Array.isArray(raw) || raw.length > 100)
        throw new TypeError("Expected at most 100 tasks in an array");
    const ids = new Set();
    const result = [];
    for (const item of raw) {
        const value = item;
        if (!isTask(value))
            throw new TypeError("Invalid task record");
        if (ids.has(value.id))
            throw new TypeError("Duplicate task ID");
        ids.add(value.id);
        result.push({ id: value.id, title: value.title, minutes: value.minutes, done: value.done,
            ...(value.note === undefined ? {} : { note: value.note }) });
    }
    return result;
}
function filterTasks(tasks, filter) {
    return tasks.filter(t => filter === "all" || t.done === (filter === "done"));
}
function byDuration(tasks) {
    return [...tasks].sort((a, b) => a.minutes - b.minutes);
}
function summarize(tasks) {
    const completed = tasks.filter(t => t.done).length;
    return { total: tasks.length, completed, remaining: tasks.length - completed,
        totalMinutes: tasks.reduce((sum, t) => sum + t.minutes, 0) };
}

window.WebWeek13Runtime=Object.freeze(exports);})();
