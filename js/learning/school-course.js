const contentVersion = '1.0';

async function read(base, path, json = false) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw Error('Biology preview unavailable');
  return json ? response.json() : response.text();
}

function enhanceDiagram(figure) {
  const image = figure.querySelector('img');
  const enlarged = image.cloneNode();
  for (const view of [image, enlarged]) {
    view.addEventListener('error', () => { view.src = view.src.replace(/\.svg$/, '.png'); }, { once: true });
  }
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', image.alt);
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close diagram';
  close.addEventListener('click', () => dialog.close());
  dialog.append(close, enlarged);
  const enlarge = document.createElement('button');
  enlarge.type = 'button';
  enlarge.textContent = 'Enlarge diagram';
  enlarge.addEventListener('click', () => dialog.showModal());
  if (!figure.classList.contains('biology-specimen')) figure.classList.add('bio8-diagram');
  figure.append(enlarge, dialog);
}

export async function loadSchoolCourse(courseId) {
  const base = '/' + courseId + '/';
  const manifest = await read(base, 'manifest.json', true);
  const { grade, subject } = manifest;
  const [{ records }, { createAssessmentRenderer }, , { mount }, ...quarterHtml] = await Promise.all([
    read(base, 'questions.json', true), import('/week01/activities.mjs'), import(base + 'models.js'),
    import(base + 'labs.js'), ...manifest.quarters.map((_, index) => read(base, 'quarter-' + (index + 1) + '.html')),
  ]);
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = base + 'style.css';
  document.head.append(css);
  const renderAssessment = createAssessmentRenderer(records, {
    base, attachments: {}, archiveActivities: records.filter(record => record.id.endsWith('-project')).map(record => record.id),
  });
  const fragments = new Map();
  const volumes = manifest.quarters.map((quarter, index) => {
    const documentSource = new DOMParser().parseFromString(quarterHtml[index], 'text/html');
    const lessons = [];
    let nodes;
    const introduction = [];
    for (const node of documentSource.body.children) {
      if (node.matches('h3[id]')) {
        const topic = quarter.lessons.find(lesson => lesson.screens.includes(node.id));
        const title = topic ? topic.title + ' · ' + node.textContent : node.textContent;
        const block = { id: node.id + '-reading', contentVersion, type: 'prose', text: title };
        lessons.push({
          id: node.id, title, contentVersion, presentation: 'guided-reading', prerequisites: [],
          requiredActivityIds: [], countsTowardMastery: false,
          objectives: [{ id: node.id + '-objective', text: title }], blocks: [block],
        });
        nodes = lessons.length === 1 ? introduction : [];
        fragments.set(block.id, nodes);
      } else if (node.matches('h2, h1')) nodes = undefined;
      else if (nodes) nodes.push(node);
      else if (!lessons.length) introduction.push(node);
    }
    const grouped = new Set(quarter.lessons.flatMap(topic => topic.screens));
    return {
      id: quarter.id, title: 'Quarter ' + (index + 1) + ' · ' + quarter.title, contentVersion,
      weeks: [{
        id: quarter.id + '-topics', title: quarter.title, contentVersion, lessons,
        groups: [
          ...quarter.lessons.map(topic => ({ id: topic.id, title: topic.title, screenIds: topic.screens })),
          { id: quarter.id + '-review-group', title: 'Review and project', screenIds: lessons.filter(lesson => !grouped.has(lesson.id)).map(lesson => lesson.id) },
        ],
      }],
    };
  });
  return {
    id: manifest.courseId, title: subject + ' Grade ' + grade, subject: manifest.category, catalogSection: 'High School', periodLabel: 'Quarter',
    description: courseId === 'math8' ? 'Explore numbers, algebra, geometry, data and probability through worked examples and interactive labs.' : grade === 11 ? 'Study inheritance, evolution, ecosystems and biological investigations.' : grade === 10 ? 'Explore cell transport, enzymes, circulation and control systems.' : grade === 9 ? 'Build on Grade 8 Biology with cells, body systems, inheritance and ecology.' : 'Mathematics and Natural Sciences · Explore life, plants, body systems and ecosystems.',
    contentVersion, localPreview: true, openNavigation: true, volumes,
    blockRenderers: new Map([['prose', (block, context) => {
      const content = document.createDocumentFragment();
      for (const node of fragments.get(block.id)) content.append(document.importNode(node, true));
      for (const figure of content.querySelectorAll('figure')) enhanceDiagram(figure);
      for (const marker of content.querySelectorAll('[data-assessment]')) renderAssessment(marker);
      for (const marker of content.querySelectorAll('[data-lab]')) {
        marker.className = manifest.courseId + '-lab';
        const controller = mount(marker, marker.dataset.lab, {
          initialState: context.saved.webLabState,
          onState: state => context.update({ webLabState: state }),
        });
        context.onDispose(() => controller.destroy());
      }
      return content;
    }]]),
  };
}
