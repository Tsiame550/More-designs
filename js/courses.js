import { connectCodeEditors } from './learning/code-editors.js';
import { connectLearningView } from './learning/course-view.js';
import { connectCourseEnrollment } from './learning/course-enrollment.js';

// Keep the existing learner identifiers so saved progress and editor drafts remain accessible.
const storageKey = 'more.visual-design.progress.v1';
const accountProgressKey = id => storageKey + ':' + encodeURIComponent(id);

async function loadCourseAccount() {
  const signIn = document.querySelector('[data-course-sign-in]');
  function updateSignIn() {
    signIn.href = '/login.html?mode=signin&redirect=' + encodeURIComponent(location.pathname + location.search + location.hash);
  }
  updateSignIn();
  window.addEventListener('hashchange', updateSignIn);

  const account = globalThis.AccountPages;
  try {
    if (!account.token()) return { key: storageKey };
    const { user } = await account.api('/auth/me');
    if (user?.id == null) return {};
    const name = user.name || 'Account';
    const avatar = document.querySelector('[data-account-initial]');
    avatar.textContent = name.charAt(0).toUpperCase();
    if (user.avatar_url) {
      const image = new Image();
      image.alt = '';
      image.addEventListener('load', () => avatar.replaceChildren(image), { once: true });
      image.src = user.avatar_url;
    }
    document.querySelector('[data-account-name]').textContent = name;
    document.querySelector('[data-course-account]').hidden = false;
    document.querySelector('[data-course-sign-out]').addEventListener('click', account.signOut);
    signIn.hidden = true;
    return { key: accountProgressKey(user.id), user };
  } catch {
    // Leave lessons usable without writing to another learner’s saved progress.
    return {};
  }
}

async function loadCoursePreview() {
  try {
    const base = globalThis.AccountPages.apiBase();
    const response = await fetch(base + '/api/course-preview', { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    return response.ok && (await response.json()).enabled === true;
  } catch {
    return false;
  }
}

async function loadLocalWebDevelopment() {
  const publicReading = !['localhost', '127.0.0.1'].includes(location.hostname);
  try {
    const { loadWebDevelopment } = await import('./learning/web-development.js');
    return await loadWebDevelopment({ publicReading });
  } catch (error) {
    console.warn('Web Development preview unavailable:', error.message);
    return null;
  }
}

async function loadLocalSchoolCourse(courseId) {
  const publicReading = !['localhost', '127.0.0.1'].includes(location.hostname);
  try {
    const { loadSchoolCourse } = await import('./learning/school-course.js');
    return await loadSchoolCourse(courseId, { publicReading });
  } catch (error) {
    console.warn('School course unavailable:', courseId, error.message);
    return null;
  }
}

const page = document.querySelector('[data-courses]');
if (page) {
  const [{ key, user }, preview, webDevelopment, biology8, biology9, biology10, biology11, math8, math9] = await Promise.all([loadCourseAccount(), loadCoursePreview(), loadLocalWebDevelopment(), loadLocalSchoolCourse('bio8'), loadLocalSchoolCourse('bio9'), loadLocalSchoolCourse('bio10'), loadLocalSchoolCourse('bio11'), loadLocalSchoolCourse('math8'), loadLocalSchoolCourse('math9')]);
  if (webDevelopment) {
    page.querySelector('[data-web-development-card]').closest('li').remove();
    if (location.hash === '#web-development') history.replaceState(null, '', '#course/web-development');
  }
  const enrollment = user && connectCourseEnrollment(globalThis.AccountPages);
  const renderCodeEditor = connectCodeEditors(key, user);
  const learningView = connectLearningView(page, key, preview, () => enrollment?.startLesson(), user && globalThis.AccountPages, [webDevelopment, biology8, biology9, biology10, biology11, math8, math9].filter(Boolean));
  function render() {
    const hash = location.hash;
    const engineActive = learningView.render(hash);
    const editing = renderCodeEditor(hash);
    const learning = hash === '#my-learning';
    const nav = document.querySelector(editing ? '[data-nav-code]' : learning ? '[data-nav-learning]' : '[data-nav-catalog]');
    document.querySelector('.courses-header nav > a[aria-current], [data-nav-code][aria-current]')?.removeAttribute('aria-current');
    nav.setAttribute('aria-current', 'page');
    const showCatalog = !learning && !engineActive && !editing;
    page.querySelector('[data-catalog]').hidden = !showCatalog;
    if (showCatalog) learningView.renderResume({ compact: true });
    page.querySelector('[data-learning]').hidden = !learning;
    if (learning) page.querySelector('[data-learning-empty]').hidden = learningView.renderResume();
  }

  await learningView.sync(true);
  window.addEventListener('focus', async () => {
    await learningView.sync();
    if (!location.hash || location.hash === '#my-learning') render();
  });
  window.addEventListener('hashchange', () => {
    render();
    const heading = page.querySelector('section:not([hidden]) h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus();
  });
  render();
}
