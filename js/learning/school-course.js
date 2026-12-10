const contentVersion = '1.0';

async function read(base, path, json = false) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw Error('School course unavailable');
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

function readingQuestion(records, marker) {
  const record = records.find(item => item.id === marker.dataset.assessment);
  const block = document.createElement('section');
  block.className = 'week-assessment';
  const heading = document.createElement('strong');
  heading.textContent = 'Practice question · Reading preview';
  block.append(heading);
  if (record) {
    const question = document.createElement('p');
    question.textContent = record.question;
    block.append(question);
    if (record.options?.length) {
      const list = document.createElement('ul');
      for (const option of record.options) {
        const item = document.createElement('li'); item.textContent = option; list.append(item);
      }
      block.append(list);
    }
  }
  const note = document.createElement('p');
  note.textContent = 'Try this in your notes. Online grading is not yet available for this course.';
  block.append(note);
  marker.replaceWith(block);
}

export async function loadSchoolCourse(courseId, { publicReading = false } = {}) {
  const base = '/' + courseId + '/';
  const manifest = await read(base, 'manifest.json', true);
  const { grade, subject } = manifest;
  const math9 = courseId === 'math9';
  const math9Activities = math9 ? await import('./math9-activities.js') : null;
  const reading = publicReading || math9;
  const [{ records }, { createAssessmentRenderer }, , { mount }, ...quarterHtml] = await Promise.all([
    read(base, 'questions.json', true), reading ? { createAssessmentRenderer: records => marker => readingQuestion(records, marker) } : import('/week01/activities.mjs'), reading ? null : import(base + 'models.js'),
    reading ? {} : import(base + 'labs.js'), ...manifest.quarters.map((_, index) => read(base, 'quarter-' + (index + 1) + '.html')),
  ]);
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = base + 'style.css';
  if (!reading) document.head.append(css);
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
    description: math9 ? 'Build confidence in algebra, geometry, trigonometry, vectors, matrices, data and probability with clear examples and interactive practice.' : courseId === 'math8' ? 'Explore numbers, algebra, geometry, data and probability through worked examples and interactive labs.' : grade === 11 ? 'Study inheritance, evolution, ecosystems and biological investigations.' : grade === 10 ? 'Explore cell transport, enzymes, circulation and control systems.' : grade === 9 ? 'Build on Grade 8 Biology with cells, body systems, inheritance and ecology.' : 'Mathematics and Natural Sciences · Explore life, plants, body systems and ecosystems.',
    contentVersion, localPreview: true, publicReading: reading, interactivePractice: math9, openNavigation: true, volumes,
    blockRenderers: new Map([['prose', (block, context) => {
      const content = document.createDocumentFragment();
      for (const node of fragments.get(block.id)) content.append(document.importNode(node, true));
      for (const figure of content.querySelectorAll('figure')) enhanceDiagram(figure);
      for (const marker of content.querySelectorAll('[data-assessment]')) {
        if (math9) math9Activities.mountPractice(marker, records, context);
        else renderAssessment(marker);
      }
      for (const marker of content.querySelectorAll('[data-lab]')) {
        if (math9) {
          const lab = manifest.labs.find(item => item.id === marker.dataset.lab);
          if (lab) math9Activities.mountLab(marker, lab, context);
          else marker.textContent = 'Experiment unavailable.';
          continue;
        }
        if (publicReading) {
          marker.textContent = 'Interactive laboratory coming soon to the public beta.';
          continue;
        }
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
