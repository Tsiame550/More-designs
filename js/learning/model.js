const blockTypes = new Set(['prose', 'heading', 'code', 'figure', 'callout', 'table', 'resource', 'interaction', 'practice', 'checkpoint']);
const activityTypes = new Set(['interaction', 'practice', 'checkpoint']);
const interactionTypes = new Set(['walkthrough', 'variables', 'array', 'loop', 'sequence', 'pipeline', 'java-semantics', 'control-flow', 'methods-strings', 'week01-lab', 'week02-lab', 'week03-lab', 'week04-lab', 'week05-lab', 'week06-lab', 'week07-lab', 'week08-lab', 'week09-lab', 'week10-lab', 'week11-lab', 'week12-lab', 'week13-lab', 'week14-lab', 'week15-lab', 'week16-lab']);

function requireField(condition, path, message) {
  if (!condition) throw new Error(path + ': ' + message);
}

const text = value => typeof value === 'string' && value.trim().length > 0;
const list = value => Array.isArray(value);
const strings = value => list(value) && value.every(text);
const asset = value => text(value) && /^\/(?![\/\\])/.test(value) && !value.includes('\\');
const id = value => text(value) && /^[a-z0-9][a-z0-9-]*$/.test(value);

export function validateCourse(course) {
  const seen = new Set();
  const lessons = new Set();
  function record(value, path) {
    requireField(id(value?.id) && text(value.contentVersion), path, 'requires a stable ID and contentVersion');
    requireField(!seen.has(value.id), path, 'duplicate ID ' + value.id);
    seen.add(value.id);
    return path + '/' + value.id;
  }
  function group(value, children, path) {
    const key = record(value, path);
    requireField(text(value.title) && list(value[children]) && value[children].length, key, 'requires title and ' + children);
    return key;
  }
  group(course, 'volumes', 'course');
  requireField(text(course.subject) && text(course.description), course.id, 'requires subject and description');
  for (const volume of course.volumes) {
    const vp = group(volume, 'weeks', course.id);
    for (const week of volume.weeks) {
      const wp = group(week, 'lessons', vp);
      if (week.groups != null) {
        requireField(list(week.groups), wp, 'invalid screen groups');
        const grouped = week.groups.flatMap(group => {
          requireField(id(group?.id) && text(group.title) && strings(group.screenIds) && group.screenIds.length, wp, 'invalid screen group');
          return group.screenIds;
        });
        requireField(grouped.length === week.lessons.length
          && grouped.every((screen, index) => screen === week.lessons[index]?.id), wp, 'screen groups must cover the week in order');
      }
      for (const lesson of week.lessons) {
        const lp = group(lesson, 'blocks', wp);
        requireField(strings(lesson.prerequisites) && strings(lesson.requiredActivityIds), lp, 'requires prerequisite and required activity ID arrays');
        requireField(list(lesson.objectives) && lesson.objectives.length, lp, 'requires at least one objective');
        const objectives = new Set();
        for (const objective of lesson.objectives) {
          requireField(id(objective?.id) && text(objective.text) && !objectives.has(objective.id), lp, 'invalid or duplicate objective');
          objectives.add(objective.id);
        }
        requireField(lesson.prerequisites.every(key => lessons.has(key)), lp, 'prerequisites must reference earlier lessons');
        lessons.add(lesson.id);
        const activities = new Set();
        for (const block of lesson.blocks) {
          const bp = record(block, lp);
          requireField(blockTypes.has(block.type), bp, 'unknown block type');
          if (activityTypes.has(block.type)) activities.add(block.id);
          if (['prose', 'heading', 'code', 'callout'].includes(block.type)) {
            requireField(text(block.text), bp, 'requires text');
          }
          if (block.type === 'figure') {
            requireField(asset(block.src) && [block.alt, block.caption, block.equivalent].every(text), bp, 'requires still image, alt text, caption and text equivalent');
            requireField(block.animation == null || asset(block.animation), bp, 'invalid animation asset');
          }
          if (block.type === 'table') validateTable(block, bp);
          if (block.type === 'resource') requireField(asset(block.href) && text(block.text), bp, 'requires a same-site resource and label');
          if (block.type === 'interaction') validateInteraction(block, bp);
          if (block.type === 'checkpoint' || block.type === 'practice') validateAssessment(block, bp, objectives);
        }
        requireField(lesson.requiredActivityIds.every(key => activities.has(key)), lp, 'required activity IDs must reference lesson activities');
      }
    }
  }
  return course;
}

function validateTable(block, path) {
  requireField(text(block.caption) && strings(block.headers) && block.headers.length && list(block.rows)
    && block.rows.every(row => list(row) && row.length === block.headers.length && row.every(cell => typeof cell === 'string')), path, 'invalid table');
}

function validateInteraction(block, path) {
  requireField(interactionTypes.has(block.componentType), path, 'unknown component type');
  requireField([block.title, block.instructions, block.goal, block.accessibilityText].every(text)
    && strings(block.actions) && block.actions.length && strings(block.acceptanceTests) && block.acceptanceTests.length, path, 'missing interaction contract fields');
  if (block.componentType === 'week01-lab') {
    requireField(/^i0[1-5]$/.test(block.simulation) && /^java21-w01-i0[1-5]-[a-z]+$/.test(block.assessmentId), path, 'invalid Week 1 lab');
    return;
  }
  if (['control-flow', 'week03-lab'].includes(block.componentType)) {
    requireField(/^i0[1-9]$/.test(block.simulation), path, 'unknown control-flow simulation');
    return;
  }
  if (['week12-lab', 'week13-lab', 'week14-lab', 'week15-lab', 'week16-lab'].includes(block.componentType)) {
    requireField(/^i0[1-9]$/.test(block.simulation), path, 'unknown concurrency simulation');
    return;
  }
  if (['methods-strings', 'week04-lab', 'week05-lab', 'week06-lab', 'week07-lab', 'week08-lab', 'week09-lab', 'week10-lab', 'week11-lab'].includes(block.componentType)) {
    requireField(/^i0[1-8]$/.test(block.simulation), path, 'unknown Java simulation');
    return;
  }
  if (['java-semantics', 'week02-lab'].includes(block.componentType)) {
    requireField(/^i0[1-8]$/.test(block.simulation), path, 'unknown Java teaching simulation');
    return;
  }
  if (['sequence', 'pipeline'].includes(block.componentType)) {
    const choices = block.componentType === 'sequence' ? block.items : block.messages;
    const expected = block.componentType === 'sequence' ? ['predict', 'step', 'reverse', 'reset'] : ['compile', 'run', 'edit', 'reset'];
    requireField(strings(choices) && choices.length === 2 && new Set(choices).size === 2
      && block.actions.length === expected.length && expected.every(action => block.actions.includes(action))
      && (block.componentType === 'sequence' || text(block.code)), path, 'invalid simulation contract');
    return;
  }
  requireField(list(block.states) && block.states.length && Number.isInteger(block.initialState)
    && block.initialState >= 0 && block.initialState < block.states.length, path, 'invalid snapshots or initial state');
  requireField(block.states.every(state => text(state?.feedback)
    && (state.line == null || Number.isInteger(state.line) && state.line > 0 && text(block.code) && state.line <= block.code.split('\n').length)
    && (state.values == null || (list(state.values) && state.values.every(pair => strings(pair) && pair.length === 2)))
    && (state.condition == null || text(state.condition))
    && (state.output == null || typeof state.output === 'string')), path, 'invalid snapshot');
  requireField(['review', 'last-state', 'prediction'].includes(block.completionCondition), path, 'invalid completion condition');
  if (block.completionCondition === 'prediction') {
    requireField(text(block.prediction?.answer) && text(block.prediction?.feedback), path, 'requires a prediction rule');
  }
  const expected = block.componentType === 'array' ? ['select', 'reset'] : ['previous', 'next', 'reset'];
  requireField(expected.every(action => block.actions.includes(action)) && block.actions.length === expected.length, path, 'unsupported action set');
  if (block.componentType === 'array') {
    requireField(strings(block.indices) && block.indices.length === block.states.length
      && new Set(block.indices).size === block.indices.length, path, 'requires one distinct index label per snapshot');
  }
}

function validateAssessment(block, path, objectives) {
  requireField(text(block.title) && ['formative', 'server'].includes(block.grading), path, 'requires a grading mode');
  if (block.type === 'practice' && ['coding', 'rubric'].includes(block.componentType)) {
    requireField(block.grading === 'formative' && objectives.has(block.objectiveId) && text(block.prompt) && strings(block.rubric) && block.rubric.length,
      path, 'requires an objective, prompt and review criteria');
    if (block.componentType === 'coding') {
      requireField(text(block.language) && text(block.filename) && !/[\\/]/.test(block.filename)
        && typeof block.starter === 'string' && text(block.runInstructions), path, 'requires language, filename, starter and local-run instructions');
    }
    return;
  }
  if (block.type === 'checkpoint' && block.componentType === 'timed-exam') {
    requireField(block.grading === 'server' && block.questions == null, path, 'requires a private exam bank');
    return;
  }
  requireField(list(block.questions) && block.questions.length, path, 'requires questions');
  requireField(block.threshold == null || Number.isFinite(block.threshold) && block.threshold > 0 && block.threshold <= 1, path, 'threshold must be in (0, 1]');
  const questionIds = new Set();
  for (const question of block.questions) {
    const qp = path + '/' + question?.id;
    requireField(id(question?.id) && !questionIds.has(question.id) && objectives.has(question.objectiveId)
      && text(question.prompt) && Number.isFinite(question.points) && question.points > 0, qp, 'invalid question ID, objective, prompt or points');
    if (block.grading === 'server' && question.type === 'short-answer' && question.options == null) continue;
    requireField(question.type === 'single-choice' && list(question.options) && question.options.length >= 2
      && question.options.every(option => id(option?.id) && text(option.text) && (block.grading === 'server' ? option.feedback == null : text(option.feedback)))
      && new Set(question.options.map(option => option.id)).size === question.options.length
      && (block.grading === 'server' ? question.correctOptionId == null : question.options.some(option => option.id === question.correctOptionId))
      && (question.hints == null || strings(question.hints)), qp, 'invalid choices, grading rule, hints or feedback');
    questionIds.add(question.id);
  }
}

export function gradeCheckpoint(block, answers) {
  let earned = 0;
  let possible = 0;
  const feedback = block.questions.map(question => {
    const option = question.options.find(item => item.id === answers[question.id]);
    if (!option) throw new Error('Choose an answer for each question.');
    possible += question.points;
    if (option.id === question.correctOptionId) earned += question.points;
    return option.feedback;
  });
  return { earned, possible, feedback, passed: earned / possible >= (block.threshold ?? .8) };
}

export function courseLessons(course) {
  return course.volumes.flatMap(volume => volume.weeks.flatMap(week => week.lessons));
}

export function createProgress(course, learner, storage) {
  const key = 'more.learning:' + JSON.stringify([learner, course.id, course.contentVersion]);
  const empty = () => ({ lastVisited: null, activities: {} });
  const valid = value => value && typeof value.activities === 'object' && value.activities !== null;
  let state = empty();
  let writes = [];
  function read() {
    try {
      const saved = JSON.parse(storage.getItem(key));
      return valid(saved) ? saved : empty();
    } catch {
      return null;
    }
  }
  state = read() || state;
  const activityKey = (lesson, block) => JSON.stringify(block.assessmentId ? [block.assessmentId, block.contentVersion] : [lesson.id, lesson.contentVersion, block.id, block.contentVersion]);
  const serverMastery = new Map();
  const verified = new Set();
  const formative = new Set();
  let remoteLast;
  const formativeKey = (lesson, block) => JSON.stringify([lesson.id, block.id]);
  const legacyEntry = (lesson, block) => state.activities[JSON.stringify([lesson.id, lesson.contentVersion, block.id, block.contentVersion])] || {};
  const entry = (lesson, block) => {
    const current = state.activities[activityKey(lesson, block)] || {};
    if (!block.assessmentId) return current;
    const legacy = legacyEntry(lesson, block);
    const anatomyCheckpoint = block.simulation === 'i03' && legacyEntry(lesson, {
      id: 'java21-w01-check-101', contentVersion: block.contentVersion,
    });
    const { experimentJournal, experimentVariant, experimentDraft, experimentViews, ...shared } = current;
    const view = block.screenSpecificView
      ? experimentViews?.[lesson.id] || { experimentJournal, experimentVariant, experimentDraft }
      : { experimentJournal, experimentVariant, experimentDraft };
    return { ...shared, ...view, completedAt: current.completedAt || legacy.completedAt || anatomyCheckpoint?.completedAt };
  };

  function retry() {
    if (!writes.length) return true;
    const saved = read();
    if (!saved) return false;
    for (const write of writes) write(saved);
    try {
      storage.setItem(key, JSON.stringify(saved));
      state = saved;
      writes = [];
      return true;
    } catch {
      return false;
    }
  }

  function save(write) {
    write(state);
    writes.push(write);
    return retry();
  }

  function masteryScore(lesson) {
    const required = lesson.requiredActivityIds;
    if (!required.length) {
      const completed = formative.has(formativeKey(lesson, lesson)) || Boolean(state.activities[activityKey(lesson, lesson)]?.completedAt);
      return { earned: Number(completed), total: lesson.countsTowardMastery === false ? 0 : 1 };
    }
    const earned = required.filter(key => {
      const block = lesson.blocks.find(item => item.id === key);
      if (verified.has(block.assessmentId || key)) return true;
      if (block.grading === 'server') return serverMastery.has(key);
      return formative.has(formativeKey(lesson, block)) || entry(lesson, block).completedAt;
    }).length;
    return { earned, total: required.length };
  }

  return {
    entry,
    setServerMastery(block, date) {
      if (date && !serverMastery.has(block.id)) serverMastery.set(block.id, date);
    },
    lastVisited: () => remoteLast ?? state.lastVisited,
    mergeRemote(snapshot) {
      remoteLast = snapshot.lastVisited;
      for (const key of snapshot.formative) formative.add(key);
      for (const key of snapshot.verified) verified.add(key);
    },
    verifiedCount() { return verified.size; },
    browserProgress() {
      const acknowledgments = courseLessons(course).flatMap(lesson => {
        const blocks = lesson.requiredActivityIds.length ? lesson.blocks.filter(block =>
          lesson.requiredActivityIds.includes(block.id) && block.grading === 'formative') : [lesson];
        return blocks.filter(block => entry(lesson, block).completedAt).map(block => formativeKey(lesson, block));
      });
      return { lessonId: courseLessons(course).some(lesson => lesson.id === state.lastVisited) ? state.lastVisited : null,
        formative: acknowledgments };
    },
    visit(lesson) {
      remoteLast = lesson.id;
      return save(data => { data.lastVisited = lesson.id; });
    },
    retry,
    update(lesson, block, patch, attempt) {
      const key = activityKey(lesson, block);
      return save(data => {
        const previous = data.activities[key] || {};
        const attempts = previous.attempts || [];
        const next = { ...previous };
        if (block.screenSpecificView) {
          const view = previous.experimentViews?.[lesson.id] || {
            experimentJournal: previous.experimentJournal,
            experimentVariant: previous.experimentVariant,
            experimentDraft: previous.experimentDraft,
          };
          const updatedView = { ...view };
          for (const [field, value] of Object.entries(patch)) {
            if (['experimentJournal', 'experimentVariant', 'experimentDraft'].includes(field)) updatedView[field] = value;
            else next[field] = value;
          }
          next.experimentViews = { ...previous.experimentViews, [lesson.id]: updatedView };
        } else Object.assign(next, patch);
        if (attempt && !attempts.some(item => item.id === attempt.id)) next.attempts = [...attempts, attempt];
        next.completedAt = previous.completedAt || patch.completedAt || null;
        data.activities[key] = next;
      });
    },
    masteryScore,
    mastered(lesson) {
      const { earned, total } = masteryScore(lesson);
      return total > 0 && earned === total;
    },
  };
}

export function unmetPrerequisites(course, lesson, lessons, progress) {
  const index = lessons.indexOf(lesson);
  const explicit = lesson.prerequisites.map(id => lessons.find(item => item.id === id));
  const earlier = course.sequentialMastery
    ? lessons.slice(0, index).filter(item => item.countsTowardMastery !== false)
    : [];
  return [...new Set([...earlier, ...explicit])].filter(item => !progress.mastered(item));
}
