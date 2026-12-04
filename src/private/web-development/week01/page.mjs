import { createAssessmentRenderer } from './activities.mjs';
import { renderBlock } from '/shared/blocks.js';
import { node } from '/framework.mjs';

const main = document.querySelector('main');
const navigation = node('nav', undefined, 'week-navigation');
navigation.setAttribute('aria-label', 'Week 01 teaching screens');
for (const heading of main.querySelectorAll('h3[id], h2[id]')) {
  const link = node('a', heading.textContent);
  link.href = '#' + heading.id;
  navigation.append(link);
}
main.querySelector('h2').before(navigation);
const guided = [...main.querySelectorAll('h4')].find(heading => heading.textContent.startsWith('Guided laboratory'));
const download = node('a', 'Download the local laboratory files');
download.href = 'lab-files.zip';
download.download = '';
guided.after(download);

const context = { blockRenderers: new Map([['web-week01-experiment', ({ id }) => {
  const root = node('section');
  globalThis.WebWeek01.mount(root, id, { fixtureBase: '/week01/lab/' });
  return root;
}]]) };
for (const marker of main.querySelectorAll('[data-activity]')) {
  marker.append(renderBlock({ type: 'web-week01-experiment', id: marker.dataset.activity }, context));
}

const { records } = await fetch('questions.json').then(response => response.json());
const renderAssessment = createAssessmentRenderer(records);
for (const marker of main.querySelectorAll('[data-assessment]')) renderAssessment(marker);
