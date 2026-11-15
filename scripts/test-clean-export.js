'use strict';
const assert=require('node:assert/strict'),{prepare}=require('../js/clean-export');
const bytes=text=>new TextEncoder().encode(text),text=bytes=>new TextDecoder().decode(bytes);
(async()=>{
 const input={'pages/contact.html':bytes(`<!doctype html><html><head><style>#contact .button { color: red !important; } @media(max-width:600px){.button{font-size:12px}}</style></head><body><a id="contact" class="button" style="color:blue;background:url('../assets/bg.svg');--label:&quot;hello&quot;" onclick="this.textContent='Sent'; return false;" href="/send">Send <strong>now</strong></a><textarea style="width:200px">Keep &lt;style&gt; as text</textarea><pre>  keep\n    spaces</pre><script type="module">import value from '../module.js';window.value=value;</script><script>window.exportReady=true;</script></body></html>`),'assets/bg.svg':bytes('<svg/>'),'module.js':bytes('export default 42;')};
 const files=await prepare(input),html=text(files['pages/contact.html']);
 assert(!/<style\b|\sstyle\s*=|\sonclick\s*=/i.test(html));
 for(const script of html.matchAll(/<script\b([^>]*)>/gi))assert(/\bsrc=/.test(script[1]));
 assert(html.includes('  keep\n    spaces'));assert(html.includes('Send <strong>now</strong>'));
 const css=Object.entries(files).filter(([name])=>name.endsWith('.css')).map(([,value])=>text(value)).join('\n');
 assert(css.includes('!important'));assert(css.includes('@media'));assert(css.includes('../../assets/bg.svg')||css.includes('../../../assets/bg.svg'));assert(css.includes('width: 200px'));
 const scripts=Object.entries(files).filter(([name])=>name.endsWith('.js')).map(([,value])=>text(value)).join('\n');assert(scripts.includes('addEventListener'));assert(scripts.includes('event.preventDefault()'));assert(scripts.includes('window.exportReady = true'));assert(scripts.includes('../../../module.js'));
 assert(text(input['pages/contact.html']).includes('style='),'source must not be mutated');
 assert.deepEqual(Object.keys(await prepare(files)).sort(),Object.keys(files).sort(),'repeated preparation must not create new assets');
 await assert.rejects(prepare({'index.html':bytes('<html><head><style>.broken {</style></head><body></body></html>')}),'invalid CSS must fail rather than emit broken files');
 console.log('Clean HTML export: source separation, readable formatting, CSS cascade/paths, events/modules, preformatted content, idempotency and invalid-source refusal passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
