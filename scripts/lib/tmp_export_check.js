const fs = require('fs');

global.State = {
  getAllElements: /** Read all elements. Returns an object containing frame, button. */ () => ({
    frame: {
      id: 'frame',
      type: 'rect',
      label: 'Frame',
      x: 100,
      y: 100,
      width: 800,
      height: 600,
      fill: '#fff',
      visible: true,
    },
    button: {
      id: 'button',
      type: 'rect',
      label: 'Button',
      x: 200,
      y: 300,
      width: 120,
      height: 40,
      fill: '#2563eb',
      text: 'Button',
      visible: true,
    },
  }),
  getLayerOrder: /** Read layer order. Returns an array. */ () => ['frame', 'button'],
  get: /** Read key. */ (key) => {
    if (key === 'frameWidth') return 1440;
    if (key === 'frameHeight') return 900;
    return null;
  },
  getProtoLinksFrom: /** Read proto links from. Returns the value selected by the condition. */ (id) => (id === 'button' ? [{ action: 'url', url: 'https://google.com', trigger: 'click', externalTarget: '_blank' }] : []),
};

const code = fs.readFileSync('js/codegen.js', 'utf8');
eval(code.replace('const CodeGen', 'global.CodeGen'));
const out = CodeGen.generatePage('html');
console.log('wrapper', out.includes('class="more-export-frame"'));
console.log('frame-class', out.includes('class="frame"'));
console.log('link', out.includes('href="https://google.com"'));
console.log(out.slice(out.indexOf('<div class="more-export-frame"'), out.indexOf('<div class="more-export-frame"') + 260));
