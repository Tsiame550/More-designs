const courseTitle = 'Visual Design Fundamentals';
const courseHash = '#visual-design';
const storageKey = 'more.visual-design.progress.v1';
const lessons = [
  {
    id: 'hierarchy', title: 'Make the important details easy to find',
    brief: 'A film-night poster has a huge illustration, but viewers miss the date. Visual hierarchy guides the order in which people read. Use size, weight, and placement to bring the details forward.',
    question: 'Which edit makes the date easier to find?',
    options: ['Enlarge the organizer’s logo', 'Put a bold date directly below the event title', 'Add a second illustration'],
    answer: 1,
    explanation: 'The title draws the eye first. A bold date just below it makes the date the natural next thing to read.',
    hint: 'Think about where the viewer looks immediately after reading the title.',
  },
  {
    id: 'contrast', title: 'Make the details readable',
    brief: 'The date is now easy to locate, but it sits on a photograph. Contrast is the difference between the text and its background. It needs to hold up across the entire line.',
    question: 'Which treatment works across both dark and bright parts of a photo?',
    options: ['White text directly over the photo', 'A thinner version of the current type', 'Dark text on a solid pale panel'],
    answer: 2,
    explanation: 'A solid panel gives the entire line a consistent background and a clear light–dark difference.',
    hint: 'Imagine the brightest part of the photo sitting directly under the date.',
  },
  {
    id: 'spacing', title: 'Group information that belongs together',
    brief: 'The poster needs a date, time, location, and organizer credit. A reader uses the space between elements to decide which pieces belong together.',
    question: 'How would you make the event logistics easy to scan?',
    options: ['Group date, time, and location, then leave more space above the credit', 'Space all four lines equally', 'Put the credit between the time and location'],
    answer: 0,
    explanation: 'Smaller gaps connect the logistics. A larger gap makes the organizer credit feel like its own item.',
    hint: 'Which details would a person look up together before leaving for the event?',
  },
  { id: 'project', title: 'Redesign a poster', brief: 'Choose a film night, gig, or community event. Make two versions of a poster and compare how quickly someone can find the practical details.' },
];
const lessonHash = lesson => courseHash + '/' + lesson.id;
function resumeLesson(saved) {
  return lessons.find(lesson => lesson.id === saved.current && !saved.completed.includes(lesson.id))
    || lessons.find(lesson => !saved.completed.includes(lesson.id));
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return {
      current: lessons.some(lesson => lesson.id === saved?.current) ? saved.current : null,
      completed: lessons.filter(lesson => saved?.completed?.includes?.(lesson.id)).map(lesson => lesson.id),
    };
  } catch {
    return { current: null, completed: [] };
  }
}

let progress = loadProgress();
function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    // Keep the current session usable when persistent storage is unavailable.
  }
}

const card = document.querySelector('[data-course-card]');
if (card) {
  const updateCard = () => {
    const saved = loadProgress();
    if (!saved.current) return;
    const lesson = resumeLesson(saved);
    const complete = saved.completed.length === lessons.length;
    card.querySelector('[data-course-summary]').textContent = courseTitle + ' · ' + (complete ? 'Complete' : lesson.title);
    const link = card.querySelector('[data-course-link]');
    link.href = '/courses' + (complete ? courseHash : lessonHash(lesson));
    link.textContent = complete ? 'Review course' : 'Continue learning';
  };
  updateCard();
  window.addEventListener('pageshow', updateCard);
}

const page = document.querySelector('[data-courses]');
if (page) {
  const get = name => page.querySelector('[data-' + name + ']');
  const form = get('exercise');
  let activeLesson;
  const demo = get('demo');
  const demoToggle = get('demo-toggle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // Lessons can supply visual: { still, animation, alt, caption }.
  function renderVisual() {
    const visual = activeLesson?.visual;
    demo.hidden = !visual;
    if (!visual) return;
    const image = get('visual-image');
    image.src = visual.still;
    image.alt = visual.alt;
    get('demo-caption').textContent = visual.caption;
    demoToggle.hidden = !visual.animation || reducedMotion.matches;
    demoToggle.textContent = 'Play animation';
  }

  demoToggle.addEventListener('click', () => {
    const visual = activeLesson.visual;
    const image = get('visual-image');
    const playing = image.getAttribute('src') === visual.animation;
    image.src = playing ? visual.still : visual.animation;
    demoToggle.textContent = playing ? 'Show still image' : 'Play animation';
  });
  reducedMotion.addEventListener('change', renderVisual);

  get('subject').addEventListener('change', event => {
    const subject = event.target.value;
    page.querySelectorAll('[data-subject-tile]').forEach(tile => {
      tile.hidden = Boolean(subject) && tile.dataset.subjectTile !== subject;
    });
  });

  function renderOutline(list) {
    list.replaceChildren(...lessons.map(lesson => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = lessonHash(lesson);
      link.textContent = lesson.title + (progress.completed.includes(lesson.id) ? ' · Complete' : '');
      if (lesson === activeLesson) link.setAttribute('aria-current', 'step');
      row.append(link);
      return row;
    }));
  }

  function renderProgress() {
    const count = progress.completed.length + ' of ' + lessons.length + ' lessons complete';
    get('progress').textContent = count;
    get('outline-progress').textContent = count;
    renderOutline(get('outline-list'));
    const resume = resumeLesson(progress);
    get('learning-resume').hidden = !progress.current;
    get('resume-status').textContent = courseTitle + ' · ' + count;
    const resumeLink = get('resume-link');
    resumeLink.href = resume ? lessonHash(resume) : courseHash;
    resumeLink.textContent = resume ? 'Continue learning' : 'Review course';
    const start = get('start');
    start.href = lessonHash(resume || lessons[0]);
    start.textContent = progress.current ? (resume ? 'Continue course' : 'Review from lesson 1') : 'Start course';
  }

  function render() {
    const hash = location.hash;
    activeLesson = lessons.find(lesson => lessonHash(lesson) === hash);
    get('catalog').hidden = Boolean(activeLesson) || hash === courseHash;
    get('syllabus').hidden = hash !== courseHash;
    get('lesson').hidden = !activeLesson;
    if (hash === courseHash) renderOutline(get('lesson-list'));
    renderProgress();
    if (!activeLesson) return;

    progress.current = activeLesson.id;
    saveProgress();
    const index = lessons.indexOf(activeLesson);
    const complete = progress.completed.includes(activeLesson.id);
    get('position').textContent = 'Lesson ' + (index + 1) + ' of ' + lessons.length;
    get('title').textContent = activeLesson.title;
    get('brief').textContent = activeLesson.brief;
    get('practice-title').textContent = activeLesson.options ? 'Try it' : 'Final project';
    get('takeaway').textContent = activeLesson.explanation || 'Use hierarchy to guide attention, contrast to make details legible, and spacing to show which details belong together.';
    renderVisual();
    get('feedback').textContent = complete ? 'Lesson complete.' : '';
    get('project').hidden = Boolean(activeLesson.options);
    get('finish').hidden = complete;
    form.hidden = !activeLesson.options;
    if (activeLesson.options) {
      get('question').textContent = activeLesson.question;
      get('options').replaceChildren(...activeLesson.options.map((option, optionIndex) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'answer';
        input.value = optionIndex;
        input.required = true;
        label.append(input, option);
        return label;
      }));
    }
    const next = get('next');
    next.href = lessons[index + 1] ? lessonHash(lessons[index + 1]) : courseHash;
    next.textContent = lessons[index + 1] ? 'Next lesson' : 'Back to syllabus';
    next.hidden = !complete;
  }

  function finish(message) {
    if (!progress.completed.includes(activeLesson.id)) progress.completed.push(activeLesson.id);
    saveProgress();
    renderProgress();
    get('feedback').textContent = message;
    get('next').hidden = false;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const answer = new FormData(form).get('answer');
    if (answer === null) return;
    if (Number(answer) === activeLesson.answer) finish(activeLesson.explanation);
    else get('feedback').textContent = activeLesson.hint;
  });
  get('finish').addEventListener('click', () => {
    finish('Project marked complete. Revisit the syllabus to review your progress.');
    get('finish').hidden = true;
    get('next').focus();
  });
  window.addEventListener('hashchange', () => {
    render();
    const heading = page.querySelector('section:not([hidden]) h1');
    heading.tabIndex = -1;
    heading.focus();
  });
  if (matchMedia('(max-width: 720px)').matches) get('outline').open = false;
  render();
}
