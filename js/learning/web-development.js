const base = '/week01/';

async function requireAsset(path) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error('The local Week 01 files are unavailable.');
  return response;
}

export async function loadWebDevelopment() {
  const [source, questions] = await Promise.all([
    requireAsset('').then(response => response.text()),
    requireAsset('questions.json').then(response => response.json()),
  ]);
  await import('/week01/interactive/models.js');
  await import('/week01/interactive/week01.js');
  const { createAssessmentRenderer } = await import('/week01/activities.mjs');
  const renderAssessment = createAssessmentRenderer(questions.records);

  for (const path of ['interactive/style.css', 'week.css']) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = base + path;
    document.head.append(style);
  }
  const material = new DOMParser().parseFromString(source, 'text/html').querySelector('#week-content');
  const contentVersion = '1.0';
  const groups = [];
  const fragments = new Map();
  const lessons = [];
  const introduction = [];
  let group;
  let screen;
  for (const node of material.children) {
    if (node.matches('h2:not([id])')) {
      group = {
        id: 'webdev-w01-l' + node.textContent.match(/^Lesson (\d{2})/)[1],
        title: node.textContent.replace(/^Lesson \d{2} — /, ''),
        screenIds: [],
      };
      groups.push(group);
      continue;
    }
    if (node.matches('h3[id], h2[id]')) {
      const title = node.textContent.replace(/^L\d{2}-S\d{2} — /, '');
      const block = { id: node.id + '-reading', contentVersion, type: 'prose', text: title };
      if (node.matches('h2')) {
        group = { id: node.id + '-group', title, screenIds: [] };
        groups.push(group);
      }
      group.screenIds.push(node.id);
      lessons.push({
        id: node.id, title, contentVersion, presentation: 'guided-reading',
        prerequisites: [], requiredActivityIds: [], countsTowardMastery: false,
        objectives: [{ id: node.id + '-objective', text: title }],
        blocks: [block],
      });
      screen = [];
      fragments.set(block.id, screen);
      if (lessons.length === 1) screen.push(...introduction);
      continue;
    }
    (screen ?? introduction).push(node);
  }

  return {
    id: 'web-development', contentVersion, localPreview: true, openNavigation: true,
    title: 'Web Development: From First Principles to Full Stack',
    subject: 'Web Development', catalogIcon: 'WD',
    description: 'Learn how the web works and build complete applications.',
    volumes: [{
      id: 'webdev-volume-01', contentVersion, title: 'Volume I · Understanding the Web and HTML',
      weeks: [{ id: 'webdev-w01', contentVersion, title: 'How the Internet and Web Work', groups, lessons }],
    }],
    blockRenderers: new Map([['prose', block => renderReading(fragments.get(block.id), renderAssessment)]]),
  };
}

function renderReading(nodes, renderAssessment) {
  const content = document.createDocumentFragment();
  for (const node of nodes) {
    if (node.matches('h1, h4')) {
      const heading = document.createElement('h2');
      heading.textContent = node.textContent;
      content.append(heading);
    } else {
      content.append(document.importNode(node, true));
    }
  }
  for (const image of content.querySelectorAll('img')) image.src = base + image.getAttribute('src');
  for (const marker of content.querySelectorAll('[data-activity]')) {
    globalThis.WebWeek01.mount(marker, marker.dataset.activity, {
      fixtureBase: 'http://' + location.hostname + ':4179/week01/lab/',
    });
  }
  for (const marker of content.querySelectorAll('[data-assessment]')) renderAssessment(marker);
  const guided = [...content.querySelectorAll('h2')].find(heading => heading.textContent.startsWith('Guided laboratory'));
  if (guided) {
    const download = document.createElement('a');
    download.href = base + 'lab-files.zip';
    download.download = '';
    download.textContent = 'Download the local laboratory files';
    guided.after(download);
  }
  return content;
}
