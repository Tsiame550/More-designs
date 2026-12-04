import { lessonBlockRenderers } from './lesson-blocks.mjs';
import { renderBlock } from '/shared/blocks.js';
import { experimentRenderer } from './framework.mjs';
import { websiteRequest, htmlConstruction, boxModel, flexbox } from './prototypes.mjs';
import { studio } from './studio.mjs';

const registry = new Map([
  ['request', { mode: 'Conceptual simulation', mount: websiteRequest }],
  ['html', { mode: 'Real browser rendering', mount: htmlConstruction }],
  ['box', { mode: 'Real browser rendering', mount: boxModel }],
  ['flex', { mode: 'Real browser rendering', mount: flexbox }],
  ['studio', { mode: 'Browser rendering and isolated JavaScript console', mount: studio }],
]);
const context = { render: renderBlock, blockRenderers: new Map(lessonBlockRenderers) };
context.blockRenderers.set('web-experiment', experimentRenderer(registry));
const examples = [
  ['request', 'Website request visualizer'],
  ['html', 'HTML construction laboratory'],
  ['box', 'CSS box model laboratory'],
  ['flex', 'Flexbox playground'],
  ['studio', 'Coding practice', {
    id: 'studio-demo',
    languages: ['html', 'css', 'javascript'],
    starter: {
      html: '<h1>Welcome</h1>\n<p>Edit this small page.</p>',
      css: 'body { font: 18px system-ui; padding: 1rem; }\nh1 { color: #173c6a; }',
      javascript: 'console.log("Hello from the JavaScript console");',
    },
    instructions: 'Edit the heading and run the preview. JavaScript runs in its own console.',
    expected: 'The page should have a heading and a paragraph.',
    hint: 'Use an h1 element for the heading.',
    validate: dom => dom.querySelector('h1')?.textContent.trim() && dom.querySelector('p')?.textContent.trim()
      ? 'Correct. The preview has a heading and a paragraph.'
      : 'Add a heading and a paragraph with text.',
  }],
];
const root = document.querySelector('#experiments');
for (const [id, title, options] of examples) {
  const section = renderBlock({ type: 'web-experiment', experiment: id, id, title, options }, context);
  root.append(section);
}
