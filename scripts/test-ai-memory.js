'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const saved = new Map();
const storage = { getItem: /** Read item. */ key => saved.get(key) || null, setItem: /** Set item. Returns the result of saved.set. */ (key, value) => saved.set(key, value) };
/** Load the supplied value. Returns an object containing sandbox, ai, requests. Accesses filesystem data. */
function load() {
  const requests = [];
  const sandbox = {
    console, URLSearchParams, AbortSignal, sessionStorage: storage,
    localStorage: { getItem: /** Read item. Returns the value selected by the condition. */ key => key === 'more_user_id' ? 'alice' : null },
    window: { location: { hash: '#file=one' } },
    fetch: /** Fetch url and options. Returns an object containing ok, json. */ async (url, options) => {
      requests.push(JSON.parse(options.body));
      return { ok: true, json: /** Compute json. Returns an object containing text. */ async () => ({ text: JSON.stringify({ action: 'suggest', message: 'Keep the green palette.' }) }) };
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/ai.js'), 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/ai-design.js'), 'utf8'), sandbox);
  return { sandbox, ai: sandbox.AI, requests };
}
(/** Initialize the test ai memory module in its private scope. */ async () => {
  let { sandbox, ai, requests } = load();
  await ai.chat('Design a green bakery website called Fern.');
  await ai.chat('Make the heading larger.');
  assert.strictEqual(requests[1].messages.length, 3);
  assert.match(requests[1].messages[0].content, /Fern/);
  assert.strictEqual(requests[1].messages[1].role, 'assistant');
  await sandbox.AIDesign.run('style', 'Use the same palette.', { elements: [] });
  assert.match(requests[2].messages[0].content, /Fern/);
  assert.strictEqual(requests[2].messages.at(-1).content, 'Use the same palette.');
  const beforeGreeting = requests.length;
  assert.strictEqual((await ai.chat('hi')).action, 'suggest');
  assert.strictEqual(requests.length, beforeGreeting, 'greeting replies do not depend on an AI provider');
  sandbox.fetch = /** Compute sandbox.fetch. Returns an object containing ok, json. */ async () => ({ ok: true, json: /** Compute json. Returns an object containing text. */ async () => ({ text: '{"action":"create","message":"Hello","elements":[{"type":"rect"}]}' }) });
  const reply = await ai.chat('How are you?', { readOnly: true });
  assert.strictEqual(reply.action, 'suggest', 'conversation cannot turn into creation even if the provider returns create');
  assert.strictEqual(reply.elements, undefined);

  ({ sandbox, ai, requests } = load());
  await ai.chat('What was the website called?');
  assert.match(requests[0].messages[0].content, /Fern/, 'reload restores the conversation');
  sandbox.window.location.hash = '#file=two';
  assert.strictEqual(ai.conversationMessages('hello').length, 1, 'files are isolated');
  sandbox.window.location.hash = '#file=one';
  sandbox.localStorage.getItem = /** Compute sandbox.local storage.get item. */ () => 'bob';
  assert.strictEqual(ai.conversationMessages('hello').length, 1, 'users are isolated');
  sandbox.localStorage.getItem = /** Compute sandbox.local storage.get item. Returns the value selected by the condition. */ key => key === 'more_user_id' ? 'alice' : null;
  for (let i = 0; i < 20; i++) await ai.chat('Follow-up ' + i);
  const bounded = ai.conversationMessages('latest');
  assert.ok(bounded.length <= 15);
  assert.match(bounded[0].content, /Fern/, 'initial specification survives trimming');
  ai.clearHistory();
  assert.strictEqual(ai.conversationMessages('new topic').length, 1);
  assert.strictEqual(load().ai.conversationMessages('new topic').length, 1, 'clear survives reload');
  sandbox.sessionStorage = { /** Read item. */ getItem() { throw Error('disabled'); }, /** Set item. */ setItem() { throw Error('full'); } };
  await ai.chat('Remember blue.');
  assert.match(ai.conversationMessages('and now?')[0].content, /blue/, 'storage failure keeps in-memory follow-ups');
  console.log('AI memory: chat/design continuity, reload, isolation, trimming, clear and storage fallback passed');
})().catch(/** Handle a rejected test ai memory operation. */ error => { console.error(error); process.exitCode = 1; });
