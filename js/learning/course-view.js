import { createLessonHighlights } from './lesson-highlights.js';
import { renderLessonCompanion } from './lesson-companion.js';
import { week01Companion } from './web-week01-companion.js';
import { publishedCourses } from './catalog.js';
import { courseLessons, createProgress, unmetPrerequisites, validateCourse } from './model.js';
import { element, renderBlock } from './blocks.js';

function link(label, hash) {
  const node = element('a', label);
  node.href = '/courses' + hash;
  return node;
}

const courseRoute = course => '#course/' + course.id;
function masterySummary(lessons, progress) {
  if (lessons.every(lesson => lesson.countsTowardMastery !== false)) {
    return lessons.filter(lesson => progress.mastered(lesson)).length + ' of ' + lessons.length + ' lessons mastered';
  }
  const required = lessons.filter(lesson => lesson.countsTowardMastery !== false);
  return required.filter(lesson => progress.mastered(lesson)).length + ' of ' + required.length + ' required screens mastered';
}

const lessonRoute = (course, lesson) => courseRoute(course) + '/' + lesson.id;

export function connectLearningView(page, learner, preview = false, onLessonOpen, account, localCourses = []) {
  const courses = new Map();
  const authorshipErrors = new Map();
  for (const manifest of [...publishedCourses, ...localCourses]) {
    try {
      const course = validateCourse(manifest);
      if (courses.has(course.id)) throw new Error('Duplicate catalog course ID: ' + course.id);
      courses.set(course.id, course);
    } catch (error) {
      authorshipErrors.set(manifest?.id, error.message);
      console.error('Course manifest error:', error.message);
    }
  }
  const temporaryStorage = new Map();
  const storage = learner == null ? {
    getItem: key => temporaryStorage.get(key) ?? null,
    setItem: (key, value) => temporaryStorage.set(key, value),
  } : {
    getItem: key => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  };
  const highlights = createLessonHighlights(storage, learner);
  const progressByCourse = new Map([...courses].map(([id, course]) =>
    [id, createProgress(course, learner, storage)]));
  const javaProgress = progressByCourse.get('java21');
  let pendingSync = Promise.resolve();
  function syncProgress({ lessonId = null, migrate = false, write = false } = {}) {
    if (!account || !javaProgress) return pendingSync;
    const formative = write ? javaProgress.browserProgress().formative : [];
    pendingSync = pendingSync.then(async () => {
      if (write) await account.api('/api/course-progress', 'POST', { lessonId, migrate, formative });
      javaProgress.mergeRemote(await account.api('/api/course-progress'));
    }).catch(() => {});
    return pendingSync;
  }
  const catalog = page.querySelector('[data-course-directory]');
  const highSchool = page.querySelector('[data-high-school-directory]');
  const published = [...courses.values()].map(course => {
    const item = element('li');
    const anchor = link('', courseRoute(course));
    const name = element('span', course.title);
    name.setAttribute('data-course-name', '');
    anchor.className = 'catalog-card catalog-link';
    const action = element('span', course.interactivePractice ? 'Interactive beta →' : course.publicReading ? 'Reading beta →' : course.localPreview ? 'Local preview' : 'View syllabus →');
    action.className = 'catalog-status';
    const icon = element('span', course.catalogIcon || course.title.charAt(0));
    icon.className = 'catalog-icon ' + (course.id === 'web-development' ? 'catalog-icon-green' : 'catalog-icon-blue');
    icon.setAttribute('aria-hidden', 'true');
    const details = element('span');
    details.className = 'catalog-details';
    const description = element('span', course.catalogDescription || course.description);
    description.className = 'catalog-description';
    description.id = 'catalog-description-' + course.id;
    anchor.setAttribute('aria-label', course.title);
    action.id = 'catalog-action-' + course.id;
    anchor.setAttribute('aria-describedby', description.id + ' ' + action.id);
    details.append(name, description);
    anchor.append(icon, details, action);
    item.append(anchor);
    if (course.catalogSection === 'High School' && highSchool) {
      highSchool.append(item);
      highSchool.closest('section').hidden = false;
      return null;
    }
    return item;
  }).filter(Boolean);
  catalog.prepend(...published);
  const search = page.querySelector('[data-course-search]');
  const searchStatus = page.querySelector('[data-course-search-status]');
  const courseRows = [...catalog.children, ...(highSchool?.children ?? [])].map(row => ({
    row,
    name: row.querySelector('[data-course-name]').textContent.toLowerCase(),
  }));
  function filterCourses() {
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    for (const { row, name } of courseRows) {
      row.hidden = !name.includes(query);
      if (!row.hidden) matches++;
    }
    searchStatus.textContent = !query ? '' : matches === 0 ? 'No courses found.'
      : matches + (matches === 1 ? ' course found.' : ' courses found.');
  }
  search.hidden = false;
  search.addEventListener('input', filterCourses);
  filterCourses();

  function isAvailable(course, lesson, lessons, progress) {
    return preview || unmetPrerequisites(course, lesson, lessons, progress).length === 0;
  }

  function renderWeeks(course, lessons, progress, current, openWeeks, inOutline = false) {
    const syllabus = element('div');
    syllabus.className = 'course-weeks';
    let weekNumber = 0;
    for (const volume of course.volumes) {
      const groupPanel = inOutline ? syllabus : element('section');
      if (!inOutline) {
        groupPanel.className = 'syllabus-volume';
        groupPanel.append(element('h3', volume.title));
        syllabus.append(groupPanel);
      }
      for (const week of volume.weeks) {
        const weekPanel = element('details');
        weekPanel.className = 'course-week';
        weekPanel.dataset.weekId = week.id;
        weekPanel.open = openWeeks ? openWeeks.has(week.id) : week.lessons.includes(current);
        weekNumber++;
        const numberFromId = /^webdev-w(\d+)$/.exec(week.id)?.[1];
        const label = (course.periodLabel ?? 'Week') + ' ' + (numberFromId ? Number(numberFromId) : weekNumber);
        const summary = element('summary');
        if (inOutline) summary.textContent = label + ' · ' + week.title;
        else {
          const number = element('span', label);
          number.className = 'syllabus-week-number';
          summary.append(number, element('span', week.title));
        }
        weekPanel.append(summary);
        const body = element('div');
        body.className = 'course-week-lessons';
        const groups = week.groups || [{ screenIds: week.lessons.map(lesson => lesson.id) }];
        for (const group of groups) {
          if (group.title) body.append(element(inOutline ? 'p' : 'h4', group.title));
          const list = element('ol');
          list.className = 'lesson-list';
          for (const id of group.screenIds) {
            const lesson = week.lessons.find(item => item.id === id);
            const item = element('li');
            if (isAvailable(course, lesson, lessons, progress)) {
              const anchor = link(lesson.title + (progress.mastered(lesson) ? ' · Mastered' : ''), lessonRoute(course, lesson));
              if (inOutline && lesson === current) anchor.setAttribute('aria-current', 'step');
              item.append(anchor);
            } else {
              const [first] = unmetPrerequisites(course, lesson, lessons, progress);
              item.textContent = inOutline ? lesson.title + ' · Locked'
                : lesson.title + ' · Locked until ' + first.title + ' is complete';
            }
            list.append(item);
          }
          body.append(list);
        }
        weekPanel.append(body);
        groupPanel.append(weekPanel);
      }
    }
    return syllabus;
  }

  function openedWeeks(container) {
    return new Set([...container.querySelectorAll('.course-week[open]')].map(week => week.dataset.weekId));
  }

  function replacePreservingFocus(current, replacement) {
    const focus = document.activeElement;
    const weekId = focus?.closest('.course-week')?.dataset.weekId;
    const href = focus?.getAttribute('href');
    current.replaceWith(replacement);
    if (!weekId || focus.isConnected) return;
    const week = [...replacement.querySelectorAll('.course-week')].find(item => item.dataset.weekId === weekId);
    const matchingLink = href && [...(week?.querySelectorAll('a') || [])].find(anchor => anchor.getAttribute('href') === href);
    (matchingLink || week?.querySelector('summary'))?.focus({ preventScroll: true });
  }

  function overview(course, lessons, progress, openWeeks) {
    const panel = element('div');
    panel.className = 'course-intro';
    const intro = element('div');
    intro.className = 'syllabus-intro';
    const details = element('div');
    details.className = 'syllabus-intro-details';
    details.append(element('h1', course.title), element('p', course.catalogDescription || course.description));
    intro.append(details);
    panel.append(intro);
    const actions = element('div');
    actions.className = 'syllabus-actions';
    if (lessons.some(lesson => lesson.countsTowardMastery !== false)) {
      const required = lessons.filter(lesson => lesson.countsTowardMastery !== false);
      const status = element('div');
      const meter = element('progress');
      meter.max = required.length;
      meter.value = required.filter(lesson => progress.mastered(lesson)).length;
      meter.setAttribute('aria-label', 'Course mastery');
      status.append(element('p', masterySummary(lessons, progress)), meter);
      actions.append(status);
    }
    const last = lessons.find(lesson => lesson.id === progress.lastVisited());
    const resume = (last && isAvailable(course, last, lessons, progress) ? last : null)
      || lessons.find(lesson => lesson.countsTowardMastery !== false && !progress.mastered(lesson) && isAvailable(course, lesson, lessons, progress));
    const destination = last ? resume : lessons.find(lesson => isAvailable(course, lesson, lessons, progress));
    if (destination) {
      const start = link(last ? 'Continue course' : 'Start course', lessonRoute(course, destination));
      start.className = 'course-button';
      actions.append(start);
    }
    if (actions.childElementCount) intro.append(actions);
    const heading = element('h2', 'Syllabus');
    heading.className = 'syllabus-heading';
    panel.append(heading, renderWeeks(course, lessons, progress, null, openWeeks));
    return panel;
  }

  const assessmentToken = globalThis.AccountPages.token();

  function assessmentApi(course, block, method = 'GET', body, offset = 0) {
    const account = globalThis.AccountPages;
    if (!assessmentToken) throw new Error('Sign in to submit answers and view saved submissions.');
    if (account.token() !== assessmentToken) throw new Error('Your sign-in changed. Reload this page and try again.');
    const path = '/api/course-assessments/' + [course.id, course.contentVersion, block.assessmentId || block.id].map(encodeURIComponent).join('/')
      + (block.evidence ? '/responses' : '');
    return account.api(method === 'GET' ? path + '?offset=' + offset : path, method, body);
  }

  const host = page.querySelector('[data-learning-engine]');
  const disposers = new Set();
  function renderCourse(hash) {
    const [route, query] = hash.split('?');
    const [, id, lessonId, extra] = route.split('/');
    const course = courses.get(id);
    host.replaceChildren(link('← All courses', ''));
    if (preview) {
      const notice = element('p', 'Course testing mode · All lessons are open.');
      notice.className = lessonId ? 'learning-callout' : 'syllabus-testing-notice';
      host.append(notice);
    }
    if (!course || extra !== undefined) {
      host.append(element('h1', 'Course unavailable'), element('p', 'This course is unavailable. Return to the catalog.'));
      if (authorshipErrors.has(id)) console.error(authorshipErrors.get(id));
      return;
    }
    if (course.publicReading) {
      const notice = element('p', course.interactivePractice ? 'Interactive beta · Read, explore and practise. Model-answer self-review requires instructor setup; this course does not award grades or certificates.' : 'Public reading beta · Lessons, diagrams and practice questions are available. Interactive labs, online grading and certificates are not yet enabled.');
      notice.className = 'learning-callout';
      host.append(notice);
    }
    const progress = progressByCourse.get(id);
    const lessons = courseLessons(course);
    const lesson = lessons.find(item => item.id === lessonId);
    if (!lessonId) {
      const panel = overview(course, lessons, progress);
      host.append(panel);
      if (assessmentToken) {
        const quizzes = lessons.flatMap(item => item.blocks.filter(block => block.grading === 'server' && block.componentType !== 'timed-exam'));
        Promise.allSettled(quizzes.map(async block => {
          const history = await assessmentApi(course, block);
          progress.setServerMastery(block, history.masteredAt);
        })).then(() => {
          if (panel.isConnected) replacePreservingFocus(panel, overview(course, lessons, progress, openedWeeks(panel)));
        });
      }
      return;
    }
    host.append(document.createTextNode(' · '), link('Course overview', courseRoute(course)));
    if (!lesson || !isAvailable(course, lesson, lessons, progress)) {
      const [first] = lesson ? unmetPrerequisites(course, lesson, lessons, progress) : [];
      host.append(element('h1', first ? 'Lesson locked' : 'Lesson unavailable'));
      if (first) {
        host.append(element('p', 'Complete the required checks in “' + first.title + '” to continue.'),
          link('Go to required lesson', lessonRoute(course, first)));
        if (assessmentToken) {
          const missing = unmetPrerequisites(course, lesson, lessons, progress);
          const quizzes = missing.flatMap(item => item.blocks.filter(block => block.grading === 'server' && block.componentType !== 'timed-exam'));
          Promise.allSettled(quizzes.map(async block => {
            const history = await assessmentApi(course, block);
            progress.setServerMastery(block, history.masteredAt);
          })).then(() => {
            if (quizzes.length && location.hash === hash && isAvailable(course, lesson, lessons, progress)) renderCourse(hash);
          });
        }
      }
      return;
    }
    onLessonOpen?.();
    const layout = element('div');
    layout.className = 'lesson-layout';
    const outline = element('details');
    outline.className = 'lesson-nav';
    outline.append(element('summary', 'Course outline'));
    const content = element('div');
    content.className = 'lesson-content';
    if (course.localPreview) content.classList.add('web-development-reading');
    if (lesson.presentation === 'guided-reading') content.classList.add('guided-reading');
    layout.append(outline, content);
    const companion = week01Companion(lesson.id);
    if (companion) {
      layout.classList.add('lesson-layout-with-companion');
      layout.append(renderLessonCompanion(content, companion));
    }
    host.append(layout);
    const saveError = element('p');
    saveError.setAttribute('role', 'status');
    const retry = element('button', 'Retry save');
    retry.type = 'button';
    retry.addEventListener('click', () => reportSave(progress.retry()));
    function reportSave(ok) {
      saveError.textContent = ok ? '' : 'Progress is still available here. Retry to save it in this browser.';
      retry.hidden = ok;
    }
    const navigation = element('nav');
    navigation.className = 'learning-controls';
    navigation.setAttribute('aria-label', 'Course screens');
    const masteryStatus = element('p');
    masteryStatus.setAttribute('role', 'status');
    function refreshNavigation() {
      const old = outline.querySelector('.course-weeks');
      const updated = renderWeeks(course, lessons, progress, lesson, old && openedWeeks(old), true);
      if (old) replacePreservingFocus(old, updated);
      else outline.append(updated);
      navigation.replaceChildren();
      const index = lessons.indexOf(lesson);
      const previous = lessons.slice(0, index).reverse().find(item => isAvailable(course, item, lessons, progress));
      const next = course.sequentialMastery ? lessons[index + 1]
        : lessons.slice(index + 1).find(item => isAvailable(course, item, lessons, progress));
      if (previous) navigation.append(link('Previous screen', lessonRoute(course, previous)));
      const { earned, total } = progress.masteryScore(lesson);
      if (total) {
        const score = earned + ' / ' + total + ' required checks complete';
        masteryStatus.textContent = earned === total ? score + '. Lesson mastered.'
          : score + (preview ? '.' : '. Complete the remaining checks to unlock the next screen.');
      }
      const mayContinue = preview || progress.mastered(lesson) || lesson.countsTowardMastery === false || course.openNavigation;
      if (mayContinue && (!next || isAvailable(course, next, lessons, progress))) {
        navigation.append(next ? link(course.sequentialMastery || course.openNavigation ? 'Next screen' : 'Next lesson', lessonRoute(course, next)) : link('Back to course overview', courseRoute(course)));
      } else if (course.sequentialMastery && next) {
        const locked = element('button', 'Next screen locked');
        locked.type = 'button';
        locked.disabled = true;
        navigation.append(locked);
      }
      for (const anchor of navigation.querySelectorAll('a')) anchor.className = 'course-button';

    }
    content.append(element('h1', lesson.title), saveError, retry);
    reportSave(progress.visit(lesson));
    if (course.id === 'java21') syncProgress({ lessonId: lesson.id, write: true });
    if (lesson.prerequisites.length) {
      content.append(element('p', 'Prerequisites: ' + lesson.prerequisites.map(id => lessons.find(item => item.id === id).title).join(', ')));
    }
    const objectives = element('ul');
    for (const objective of lesson.objectives) objectives.append(element('li', objective.text));
    if (lesson.presentation !== 'guided-reading') content.append(element('h2', 'Objectives'), objectives);
    for (const block of lesson.blocks) {
      content.append(renderBlock(block, {
        learner,
        blockRenderers: course.blockRenderers,
        onDispose: callback => disposers.add(callback),
        saved: progress.entry(lesson, block),
        async serverPractice(method, body) {
          if (method === 'GET' && !globalThis.AccountPages.token()) return { submission: null };
          return assessmentApi(course, block, method, body);
        },
        serverExam(method, body) {
          return assessmentApi(course, block, method, body);
        },
        async serverGrade(answers, submissionId) {
          const attempt = await assessmentApi(course, block, 'POST', { answers, submissionId });
          if (attempt.passed) progress.setServerMastery(block, attempt.at);
          if (layout.isConnected) refreshNavigation();
          return attempt;
        },
        async serverHistory(offset) {
          if (!globalThis.AccountPages.token()) return { attempts: [], nextOffset: null };
          const history = await assessmentApi(course, block, 'GET', undefined, offset);
          progress.setServerMastery(block, history.masteredAt);
          if (layout.isConnected) refreshNavigation();
          return history;
        },
        update(patch, attempt) {
          const wasMastered = progress.mastered(lesson);
          reportSave(progress.update(lesson, block, patch, attempt));
          if (patch.completedAt && course.id === 'java21') {
            syncProgress({ write: true }).then(() => { if (layout.isConnected) refreshNavigation(); });
          }
          if (patch.completedAt || wasMastered !== progress.mastered(lesson)) refreshNavigation();
        },
      }));
    }
    if (!lesson.requiredActivityIds.length && lesson.countsTowardMastery !== false) {
      const review = element('button', 'Mark lesson reviewed');
      review.type = 'button';
      review.disabled = progress.mastered(lesson);
      review.addEventListener('click', () => {
        reportSave(progress.update(lesson, lesson, { completedAt: new Date().toISOString() }));
        refreshNavigation();
        if (course.id === 'java21') syncProgress({ write: true });
        review.disabled = true;
        navigation.querySelector('a')?.focus();
      });
      content.append(review);
    }
    content.append(masteryStatus, navigation);
    disposers.add(highlights.mount(content, route, course.title + ' · ' + lesson.title, new URLSearchParams(query).get('highlight')));
    refreshNavigation();
  }
  return {
    sync: (initial = false) => syncProgress(initial && javaProgress
      ? { lessonId: javaProgress.browserProgress().lessonId, write: true, migrate: true } : {}),
    render(hash) {
      for (const dispose of disposers) dispose();
      disposers.clear();
      const active = hash.startsWith('#course/');
      host.hidden = !active;
      if (active) renderCourse(hash);
      return active;
    },
    renderResume({ compact = false } = {}) {
      if (!compact) highlights.review(page.querySelector('[data-review-queue]'));
      const list = page.querySelector(compact ? '[data-catalog-resume]' : '[data-engine-resume]');
      list.replaceChildren();
      for (const [id, course] of courses) {
        const progress = progressByCourse.get(id);
        if (!progress.lastVisited()) continue;
        const lessons = courseLessons(course);
        const latest = lessons.find(lesson => lesson.id === progress.lastVisited());
        const next = latest && isAvailable(course, latest, lessons, progress)
          ? latest : lessons.find(lesson => lesson.countsTowardMastery !== false && !progress.mastered(lesson) && isAvailable(course, lesson, lessons, progress));
        if (compact) {
          if (!next) continue;
          const row = element('div');
          row.className = 'catalog-row catalog-resume';
          const resume = link('Resume →', lessonRoute(course, next));
          resume.setAttribute('aria-label', 'Resume ' + course.title + ' · ' + next.title);
          row.append(element('span', course.title + ' · ' + next.title), resume);
          list.append(row);
          continue;
        }
        const card = element('article');
        card.className = 'learning-resume';
        const details = element('div');
        details.append(element('h2', course.title), element('p', masterySummary(lessons, progress)));
        if (account && id === 'java21') details.append(element('p', progress.verifiedCount() + ' verified activities'));
        card.append(details, link(next ? 'Continue learning' : 'Review course', next ? lessonRoute(course, next) : courseRoute(course)));
        list.append(card);
      }
      const hasProgress = list.childElementCount > 0;
      if (compact) list.hidden = !hasProgress;
      return hasProgress;
    },
  };
}
