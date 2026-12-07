const packages = [
  { number: '01', title: 'How the Internet and Web Work', fixture: 'lab/', runtime: 'WebWeek01' },
  { number: '02', title: 'HTML from First Principles', fixture: 'interactive/fixtures/', runtime: 'WebWeek02' },
  { number: '03', title: 'Semantic HTML, Images and Multimedia', runtime: 'WebWeek03', media: 'lab/media-demo.html' },
  { number: '04', title: 'Forms, Accessibility and Website Structure', runtime: 'WebWeek04', project: 'M01' },
  { number: '05', title: 'CSS Fundamentals, Cascade and Box Model', runtime: 'WebWeek05',
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true },
  { number: '06', title: 'Positioning, Flexbox and Grid', runtime: 'WebWeek06',
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true },
  { number: '07', title: 'Responsive Design and UI Design Principles', runtime: 'WebWeek07',
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '08', title: 'Animations, Transitions, SVG and Design Systems', runtime: 'WebWeek08',
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '09', title: 'JavaScript Fundamentals', runtime: 'WebWeek09',
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '10', title: 'Functions, Arrays, Objects and Modules', runtime: 'WebWeek10',
    archiveActivities: ['L01', 'R01', 'D01', 'M01'], placement: true, privateRubrics: true },
  { number: '11', title: 'DOM, Events and Interactive Interfaces', runtime: 'WebWeek11',
    classicScripts: ['frame-bundle.js', 'week11.js'], sessionLabs: ['I03'],
    archiveActivities: ['L01', 'R01', 'D01', 'M01'], placement: true, privateRubrics: true },
  { number: '12', title: 'Asynchronous JavaScript, Fetch, APIs and Browser Storage', runtime: 'WebWeek12',
    classicScripts: ['frame-bundle.js', 'week12.js'],
    archiveActivities: ['L01', 'R01', 'D01', 'M01'], placement: true },
  { number: '13', title: 'TypeScript and Modern Development Tools', runtime: 'WebWeek13',
    dependencies: ['records.js', 'runtime.js'],
    archiveActivities: ['LAB01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '14', title: 'React, JSX, Components and Props', runtime: 'WebWeek14',
    reactRuntime: 'react-runtime.js',
    archiveActivities: ['LAB01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '15', title: 'State, Hooks, Forms and Routing', runtime: 'WebWeek15',
    stylesheet: 'bundle/style.css', entry: 'bundle/week15.js',
    archiveActivities: ['LAB01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '16', title: 'Application Architecture, Testing and Performance', runtime: 'WebWeek16',
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '17', title: 'Node.js and Server Fundamentals', runtime: 'WebWeek17',
    dependencies: ['routing.js', 'records.js'],
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '18', title: 'Express, REST APIs and Middleware', runtime: 'WebWeek18',
    dependencies: ['service.js'],
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '19', title: 'PostgreSQL and Database Integration', runtime: 'WebWeek19',
    dependencies: ['fixtures.js'],
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '20', title: 'Authentication, Authorization and Secure Applications', runtime: 'WebWeek20',
    dependencies: ['policy.js'],
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
  { number: '21', title: 'Connecting Frontend and Backend', runtime: 'WebWeek21',
    archiveActivities: ['L01', 'R01', 'T01', 'M01'], placement: true, privateRubrics: true },
];

const week22Draft = {
  number: '22', title: 'Testing, Accessibility and Production Quality', runtime: 'WebWeek22',
  archiveActivities: ['EVIDENCE'], placement: true, privateRubrics: true,
};

const week23Draft = {
  number: '23', title: 'Git, Docker, Deployment and Monitoring', runtime: 'WebWeek23',
  archiveActivities: ['EVIDENCE'], placement: true, privateRubrics: true,
  dependencies: ['release.js'],
};

const week24Draft = {
  number: '24', title: 'Capstone Project and Career Preparation', runtime: 'WebWeek24',
  archiveActivities: ['EVIDENCE'], placement: true, privateRubrics: true,
  dependencies: ['capstone.js'],
};

async function draftIsAvailable(number) {
  return fetch('/week' + number + '/manifest.json', { signal: AbortSignal.timeout(3000) })
    .then(response => response.ok && response.headers.get('Content-Type')?.startsWith('application/json'))
    .catch(() => false);
}

async function requireAsset(base, path) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('The local lesson files are unavailable.');
  return response;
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

export async function loadWebDevelopment({ publicReading = false } = {}) {
  const createAssessmentRenderer = publicReading ? records => marker => readingQuestion(records, marker) : (await import('/week01/activities.mjs')).createAssessmentRenderer;
  const contentVersion = '1.0';
  const drafts = [week22Draft, week23Draft, week24Draft];
  const available = await Promise.all(drafts.map(({ number }) => draftIsAvailable(number)));
  const visiblePackages = [...packages, ...drafts.filter((_, index) => available[index])];
  const settled = [];
  // Limit concurrent public reads on small production instances.
  if (publicReading) {
    for (let index = 0; index < visiblePackages.length; index += 4) {
      settled.push(...await Promise.allSettled(visiblePackages.slice(index, index + 4)
        .map(pkg => loadWeek(pkg, createAssessmentRenderer, contentVersion, true))));
    }
  } else {
    settled.push(...await Promise.allSettled(visiblePackages.map(pkg => loadWeek(pkg, createAssessmentRenderer, contentVersion))));
  }
  if (!publicReading && settled.some(item => item.status === 'rejected')) throw settled.find(item => item.status === 'rejected').reason;
  const materials = settled.flatMap((item, index) => {
    if (item.status === 'fulfilled') return [item.value];
    console.warn('Week unavailable:', visiblePackages[index].number, item.reason?.message);
    return [];
  });
  if (!materials.length) throw new Error('No Web Development weeks could be loaded.');
  const byBlock = new Map(materials.flatMap(material => [...material.fragments]));
  return {
    id: 'web-development', contentVersion, localPreview: true, publicReading, openNavigation: true,
    title: 'Web Development: From First Principles to Full Stack',
    subject: 'Web Development', catalogIcon: 'WD',
    description: 'Learn how the web works and build complete applications.',
    volumes: [{
      id: 'webdev-volume-01', contentVersion, title: 'Volume I · Understanding the Web and HTML',
      weeks: materials.filter(({ week }) => /^webdev-w0[1-4]$/.test(week.id)).map(material => material.week),
    }, {
      id: 'webdev-volume-02', contentVersion, title: 'Volume II · CSS and Professional Web Design',
      weeks: materials.filter(({ week }) => /^webdev-w0[5-8]$/.test(week.id)).map(material => material.week),
    }, {
      id: 'webdev-volume-03', contentVersion, title: 'Volume III · JavaScript and Browser Programming',
      weeks: materials.filter(({ week }) => /^webdev-w(?:09|1[012])$/.test(week.id)).map(material => material.week),
    }, {
      id: 'webdev-volume-04', contentVersion, title: 'Volume IV · Modern Front-End Engineering',
      weeks: materials.filter(({ week }) => /^webdev-w1[3-6]$/.test(week.id)).map(material => material.week),
    }, {
      id: 'webdev-volume-05', contentVersion, title: 'Volume V · Backend and Database Engineering',
      weeks: materials.filter(({ week }) => /^webdev-w(?:1[7-9]|20)$/.test(week.id)).map(material => material.week),
    }, {
      id: 'webdev-volume-06', contentVersion, title: 'Volume VI · Full-Stack Software Development',
      weeks: materials.filter(({ week }) => /^webdev-w2[1-4]$/.test(week.id)).map(material => material.week),
    }].filter(volume => volume.weeks.length),
    blockRenderers: new Map([['prose', (block, context) => {
      const { nodes, options } = byBlock.get(block.id);
      return renderReading(nodes, options, context);
    }]]),
  };
}

async function loadWeek(pkg, createAssessmentRenderer, contentVersion, publicReading = false) {
  const base = '/week' + pkg.number + '/';
  const [source, questions, attachments, mediaSource, rubrics, placements] = await Promise.all([
    requireAsset(base, '').then(response => response.text()),
    requireAsset(base, 'questions.json').then(response => response.json()),
    !publicReading && pkg.number !== '01' ? requireAsset(base, 'practical-files.json').then(response => response.json()) : {},
    !publicReading && pkg.media ? requireAsset(base, pkg.media).then(response => response.text()) : null,
    (!publicReading && (pkg.project || (pkg.archiveActivities && !pkg.privateRubrics))) ? requireAsset(base, 'rubrics.json').then(response => response.json()) : {},
    !publicReading && pkg.placement ? requireAsset(base, 'placement.json').then(response => response.json()) : null,
  ]);
  let reactRuntime;
  if (!publicReading) {
  if (pkg.number === '01') await import('/week01/interactive/models.js');
  if (pkg.number === '03') await import('/week03/interactive/assets.js');
  for (const dependency of pkg.dependencies ?? []) await import(base + 'interactive/' + dependency);
  reactRuntime = pkg.reactRuntime && await import(base + 'interactive/' + pkg.reactRuntime);
  if (pkg.classicScripts) {
    for (const filename of pkg.classicScripts) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = base + 'interactive/' + filename;
        script.onload = resolve;
        script.onerror = () => reject(new Error('The local lab script is unavailable.'));
        document.head.append(script);
      });
    }
  } else {
    await import(base + (pkg.entry ?? 'interactive/week' + pkg.number + '.js'));
  }
  }
  const renderAssessment = createAssessmentRenderer(questions.records, { base, attachments, rubrics, archiveActivity: pkg.project, archiveActivities: pkg.archiveActivities });

  const stylesheets = [pkg.stylesheet ?? 'interactive/style.css', ...(pkg.number === '01' ? ['week.css'] : [])];
  if (!publicReading) await Promise.all(stylesheets.map(path => new Promise((resolve, reject) => {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = base + path;
    style.onload = resolve;
    style.onerror = () => reject(new Error('The local lesson stylesheet is unavailable.'));
    document.head.append(style);
  })));
  const media = mediaSource && new DOMParser().parseFromString(mediaSource, 'text/html').querySelector('main section');
  const options = { reactRuntime, base, pkg, renderAssessment, states: new Map(), media, publicReading };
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

  if (placements) {
    const mounted = [...fragments].flatMap(([id, { nodes }]) =>
      nodes.filter(node => node.hasAttribute('data-activity')).map(node => ({
        activity: node.dataset.activity, screen: id.slice(0, -'-reading'.length),
      })));
    const expected = new Set(placements.map(({ activity, screen }) => activity + '/' + screen));
    if (mounted.length !== placements.length || !mounted.every(({ activity, screen }) =>
      expected.delete(activity + '/' + screen))) {
      throw new Error('The activity placements do not match the lesson source.');
    }
  }

  return {
    week: { id: 'webdev-w' + pkg.number, contentVersion, title: pkg.title, groups, lessons },
    fragments,
  };
}

function renderReading(nodes, { base, pkg, renderAssessment, states, media, reactRuntime, publicReading }, context) {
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
    if (publicReading) {
      marker.textContent = 'Interactive laboratory coming soon to the public beta. Read the experiment instructions above.';
      continue;
    }
    const id = marker.dataset.activity;
    if (pkg.number !== '01') marker.setAttribute('data-week' + pkg.number + '-lab', '');
    if (pkg.placement) {
      let controller;
      context.onDispose(() => controller?.destroy());
      queueMicrotask(() => {
        if (!marker.isConnected) return;
        const sessionOnly = pkg.sessionLabs?.includes(id);
        const initialState = sessionOnly ? states.get(id) : context.saved.webLabState;
        let last = JSON.stringify(initialState ?? {});
        controller = globalThis[pkg.runtime].mount(marker, id, {
          initialState,
          ...(reactRuntime && { React: reactRuntime.React, ReactDOM: { createRoot: reactRuntime.createRoot } }),
          onState(state) {
            const next = JSON.stringify(state);
            if (next !== last) {
              last = next;
              if (sessionOnly) states.set(id, state);
              else context.update({ webLabState: state });
            }
          },
        });
      });
      continue;
    }
    globalThis[pkg.runtime].mount(marker, id, {
      ...(pkg.fixture && { fixtureBase: 'http://' + location.hostname + ':4179' + base + pkg.fixture }),
      initialState: states.get(id),
      onState: state => {
        if (pkg.number === '04') {
          delete state.note;
          delete state.email;
        }
        states.set(id, state);
      },
    });
  }
  for (const marker of content.querySelectorAll('[data-assessment]')) renderAssessment(marker);
  if (media) {
    const instruction = [...content.querySelectorAll('p')].find(paragraph =>
      paragraph.textContent.startsWith('Open media-demo.html through the supplied local server'));
    if (instruction) {
      const demo = document.importNode(media, true);
      for (const [tag, attribute] of [['source', 'src'], ['track', 'src'], ['video', 'poster'], ['a', 'href']]) {
        for (const node of demo.querySelectorAll(tag + '[' + attribute + ']')) {
          node.setAttribute(attribute, new URL(node.getAttribute(attribute), new URL(base + pkg.media, location.origin)).href);
        }
      }
      instruction.after(demo);
    }
  }
  const guided = [...content.querySelectorAll('h2, h3')].find(heading => /^Guided lab(?:oratory)?\b/.test(heading.textContent));
  if (!publicReading && (guided || (pkg.placement && nodes.some(node => ['L01', 'LAB01'].includes(node.dataset.assessment))))) {
    const download = document.createElement('a');
    download.href = base + 'lab-files.zip';
    download.download = '';
    download.textContent = 'Download the local laboratory files';
    if (guided) guided.after(download);
    else content.prepend(download);
  }
  return content;
}
