'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../js/ai.js'), 'utf8');
// Exercise the panel's actual send handler with the canvas agent enabled.
const handler = source.slice(source.indexOf('    async function _send('), source.indexOf("    sendBtn.addEventListener('click'"));
const greeting = source.slice(source.indexOf('  function _isGreeting('), source.indexOf('  async function chat('));
async function main() {
  const messages = [];
  let edits = 0, chats = 0;
  const box = {
    _media: [], input: { style: {}, focus() {} }, sendBtn: {}, clearBtn: {},
    _syncMemory: () => false, _hideChips() {},
    _appendMessage: (text, role) => messages.push({ text, role }),
    _appendThinking: () => ({ remove() {} }),
    chat: async () => { chats++; return { message: 'Hi! What would you like to work on?' }; },
    AICanvasAgent: { execute: async () => { edits++; return { message: 'Edit planned' }; } },
    _liveBuild: null, _showProposal() {}, _paintContext() {},
    _exploreMode: 'fresh', conversationMessages: () => [],
  };
  vm.createContext(box);
  vm.runInContext(greeting + handler + '\nglobalThis.send = _send;', box);
  for (const text of ['hi', ' Hello! ', 'hey', 'Good morning']) {
    await box.send(text);
    assert.match(messages.at(-1).text, /^Hi!/);
    assert.equal(box.sendBtn.disabled, false);
  }
  assert.equal(chats, 4);
  assert.equal(edits, 0, 'greetings must bypass the canvas planner');
  await box.send('Hi, make the button green');
  assert.equal(edits, 1, 'a design request beginning with hi still reaches the planner');
  await box.send('hi', 'review');
  assert.equal(edits, 2, 'explicit workflows retain their routing');
  console.log('AI greeting routing checks passed');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
