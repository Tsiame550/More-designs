const packages = [
  { number: '01', title: 'How the Internet and Web Work', fixture: 'lab/', runtime: 'WebWeek01' },
  { number: '02', title: 'HTML from First Principles', fixture: 'interactive/fixtures/', runtime: 'WebWeek02' },
];

async function requireAsset(base, path) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error('The local lesson files are unavailable.');
  return response;
}

export async function loadWebDevelopment() {
  const { createAssessmentRenderer } = await import('/week01/activities.mjs');
  const contentVersion = '1.0';
  const materials = await Promise.all(packages.map(pkg => loadWeek(pkg, createAssessmentRenderer, contentVersion)));
  const byBlock = new Map(materials.flatMap(material => [...material.fragments]));
  return {
    id: 'web-development', contentVersion, localPreview: true, openNavigation: true,
    title: 'Web Development: From First Principles to Full Stack',
    subject: 'Web Development', catalogIcon: 'WD',
    description: 'Learn how the web works and build complete applications.',
    volumes: [{
      id: 'webdev-volume-01', contentVersion, title: 'Volume I · Understanding the Web and HTML',
      weeks: materials.map(material => material.week),
    }],
    blockRenderers: new Map([['prose', block => {
      const { nodes, options } = byBlock.get(block.id);
      return renderReading(nodes, options);
    }]]),
  };
}

async function loadWeek(pkg, createAssessmentRenderer, contentVersion) {
  const base = '/week' + pkg.number + '/';
  const [source, questions, attachments] = await Promise.all([
    requireAsset(base, '').then(response => response.text()),
    requireAsset(base, 'questions.json').then(response => response.json()),
    pkg.number === '02' ? requireAsset(base, 'practical-files.json').then(response => response.json()) : {},
  ]);
  if (pkg.number === '01') await import('/week01/interactive/models.js');
  await import(base + 'interactive/week' + pkg.number + '.js');
  const renderAssessment = createAssessmentRenderer(questions.records, { base, attachments });

  for (const path of ['interactive/style.css', ...(pkg.number === '01' ? ['week.css'] : [])]) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = base + path;
    document.head.append(style);
  }
  const options = { base, pkg, renderAssessment, states: new Map() };
  const material = new DOMParser().parseFromString(source, 'text/html').querySelector('#week-content');
  const groups = [];
  const fragments = new Map();
  const lessons = [];
  const introduction = [];
  let group;
  let screen;
  for (const node of material.children) {
    if (node.matches('h2:not([id])')) {
      group = {
        id: 'webdev-w' + pkg.number + '-l' + node.textContent.match(/^Lesson (\d{2})/)[1],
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
      fragments.set(block.id, { nodes: screen, options });
      if (lessons.length === 1) screen.push(...introduction);
      continue;
    }
    (screen ?? introduction).push(node);
  }

  return {
    week: { id: 'webdev-w' + pkg.number, contentVersion, title: pkg.title, groups, lessons },
    fragments,
  };
}

function renderReading(nodes, { base, pkg, renderAssessment, states }) {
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
    const id = marker.dataset.activity;
    if (pkg.number === '02') marker.dataset.week02Lab = '';
    globalThis[pkg.runtime].mount(marker, id, {
      fixtureBase: 'http://' + location.hostname + ':4179' + base + pkg.fixture,
      initialState: states.get(id),
      onState: state => states.set(id, state),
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
