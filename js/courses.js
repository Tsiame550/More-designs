import { connectCodeEditors } from './learning/code-editors.js';
import { connectLearningView } from './learning/course-view.js';
import { connectStudentCard } from './learning/student-card.js';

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

const page = document.querySelector('[data-courses]');
if (page) {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const webDevelopment = page.querySelector('[data-web-development-preview]');
  if (local) {
    const card = page.querySelector('[data-web-development-card]');
    const control = document.createElement('a');
    control.href = '#web-development';
    control.className = card.className + ' catalog-link';
    card.querySelector('[data-web-development-status]').textContent = 'Local preview';
    control.append(...card.childNodes);
    card.replaceWith(control);
  }
  const [{ key, user }, preview] = await Promise.all([loadCourseAccount(), loadCoursePreview()]);
  const studentCard = user && connectStudentCard(globalThis.AccountPages, user);
  const renderCodeEditor = connectCodeEditors(key, user);
  const learningView = connectLearningView(page, key, preview, () => studentCard?.startLesson(), user && globalThis.AccountPages);
  function render() {
    const hash = location.hash;
    const engineActive = learningView.render(hash);
    const editing = renderCodeEditor(hash);
    const learning = hash === '#my-learning';
    const nav = document.querySelector(editing ? '[data-nav-code]' : learning ? '[data-nav-learning]' : '[data-nav-catalog]');
    document.querySelector('.courses-header nav > a[aria-current], [data-nav-code][aria-current]')?.removeAttribute('aria-current');
    nav.setAttribute('aria-current', 'page');
    const showWebDevelopment = local && hash === '#web-development';
    webDevelopment.hidden = !showWebDevelopment;
    if (showWebDevelopment) {
      const frame = webDevelopment.querySelector('iframe');
      if (!frame.hasAttribute('src')) frame.src = 'http://' + location.hostname + ':4179/week01/';
    }
    const showCatalog = !learning && !engineActive && !editing && !showWebDevelopment;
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
