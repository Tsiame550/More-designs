export function summarize(tasks){return {total:tasks.length,completed:tasks.filter(t=>t.done).length};}
