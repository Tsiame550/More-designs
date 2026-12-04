import { code, node } from './framework.mjs';

const tokens = {
  html: /<!--[\s\S]*?-->|<\/?[\w-]+|(?:["'])(?:[^"']*)(?:["'])/g,
  css: /\/\*[\s\S]*?\*\/|#[\da-f]+\b|[-\w]+(?=\s*:)|\b\d+(?:\.\d+)?(?:px|rem|em|%)?/gi,
  javascript: /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:const|let|var|function|return|if|else|for|while|true|false|null|await|async|import|export|new|class|throw)\b/g,
};

function sample(block) {
  const pre = code();
  const source = node('code');
  const pattern = tokens[block.language?.toLowerCase()];
  let offset = 0;
  for (const match of pattern ? block.text.matchAll(pattern) : []) {
    source.append(block.text.slice(offset, match.index), node('span', match[0], 'code-token'));
    offset = match.index + match[0].length;
  }
  source.append(block.text.slice(offset));
  pre.append(source);
  return pre;
}

function comparison(block, context) {
  const group = node('div', undefined, 'columns');
  for (const side of block.sides) {
    const section = node('section');
    section.append(node('h3', side.title), ...side.blocks.map(child => context.render(child, context)));
    group.append(section);
  }
  return group;
}

function definition(block) {
  const group = node('dl');
  group.append(node('dt', block.term), node('dd', block.text));
  return group;
}

export const lessonBlockRenderers = new Map([
  ['web-code', sample],
  ['web-comparison', comparison],
  ['web-definition', definition],
]);
