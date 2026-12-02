const editors = new Map([
  ['java', ['Java', 'Main.java', 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, Java!");\n    }\n}\n']],
  ['python', ['Python', 'main.py', 'print("Hello, Python!")\n']],
  ['html', ['HTML', 'index.html', '<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <title>My page</title>\n</head>\n<body>\n  <h1>Hello, HTML!</h1>\n  <p>Edit this page and preview the result.</p>\n</body>\n</html>\n']],
  ['css', ['CSS', 'styles.css', 'body {\n  font-family: system-ui, sans-serif;\n  padding: 2rem;\n}\n\nh1 {\n  color: #3449cc;\n}\n']],
  ['cpp', ['C++', 'main.cpp', '#include <iostream>\n\nint main() {\n    std::cout << "Hello, C++!\\n";\n    return 0;\n}\n']],
  ['csharp', ['C#', 'Program.cs', 'using System;\n\nConsole.WriteLine("Hello, C#!");\n']],
  ['c', ['C', 'main.c', '#include <stdio.h>\n\nint main(void) {\n    puts("Hello, C!");\n    return 0;\n}\n']],
  ['javascript', ['JavaScript', 'main.js', 'console.log("Hello, JavaScript!");\n']],
]);

export function connectCodeEditors(learnerKey, user) {
  const menu = document.querySelector('[data-course-tools]');
  const toggle = menu.querySelector('[data-tools-toggle]');
  const links = menu.querySelector('ul');
  const panel = document.querySelector('[data-code-editor]');
  const source = panel.querySelector('textarea');
  const title = panel.querySelector('h1');
  const filename = panel.querySelector('label');
  const status = panel.querySelector('[data-editor-status]');
  const preview = panel.querySelector('[data-preview-source]');
  const frame = panel.querySelector('iframe');
  const drafts = new Map();
  let active, editor, loadedExample, runVersion = 0, editorVersion = 0;
  const java = panel.querySelector('[data-java-console]');
  const run = java.querySelector('button');
  const input = java.querySelector('textarea');
  const javaStatus = java.querySelector('[role=status]');
  const output = java.querySelector('pre');
  const diagnostics = java.querySelector('[data-java-diagnostics]');
  const account = globalThis.AccountPages;
  const availability = user ? account.api('/api/course-java').catch(() => ({ enabled: false })) : Promise.resolve({ enabled: false });

  document.addEventListener('click', event => {
    const example = event.target.closest('[data-open-java-example]');
    if (!example) return;
    loadedExample = example.dataset.openJavaExample;
    if (location.hash === '#code/java/week01-main') render(location.hash);
    else location.hash = '#code/java/week01-main';
  });

  function setMenu(open) {
    links.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.addEventListener('click', () => setMenu(links.hidden));
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) {
      if (links.contains(document.activeElement)) toggle.focus();
      setMenu(false);
    }
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !links.hidden) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  menu.addEventListener('focusout', event => {
    if (!menu.contains(event.relatedTarget)) setMenu(false);
  });

  const key = id => 'more.courses.editor.' + learnerKey + '.' + id;
  function read(id) {
    if (drafts.has(id)) return drafts.get(id);
    const starter = editors.get(id)[2];
    try {
      return learnerKey ? localStorage.getItem(key(id)) ?? starter : starter;
    } catch {
      return starter;
    }
  }

  function saveDraft() {
    drafts.set(active, source.value);
    try {
      if (learnerKey) localStorage.setItem(key(active), source.value);
      status.textContent = learnerKey ? 'Draft saved in this browser.' : 'Draft kept for this session.';
    } catch {
      status.textContent = 'Draft kept for this session.';
    }
  }

  source.addEventListener('input', saveDraft);

  panel.querySelector('[data-download-source]').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([source.value], { type: 'text/plain;charset=utf-8' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = editors.get(active.split('/')[0])[1];
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  preview.addEventListener('click', () => {
    const policy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'">';
    const css = read('css').replace(/<\/style/gi, '<\\/style');
    frame.srcdoc = policy + '<style>' + css + '</style>' + read('html');
    frame.hidden = false;
  });

  run.addEventListener('click', async () => {
    const version = ++runVersion;
    run.disabled = true;
    javaStatus.textContent = 'Compiling and running…';
    output.hidden = true;
    diagnostics.replaceChildren();
    try {
      const result = await account.api('/api/course-java', 'POST', { source: source.value, input: input.value });
      if (version !== runVersion) return;
      javaStatus.textContent = result.status;
      output.textContent = result.output || 'No console output.';
      output.hidden = false;
      const lines = new Set(Array.from(result.output.matchAll(/Main\.java:(\d+)/g), match => Number(match[1])));
      for (const number of lines) {
        const jump = document.createElement('button');
        jump.type = 'button';
        jump.textContent = 'Go to line ' + number;
        jump.addEventListener('click', () => {
          if (!editor) {
            const offset = source.value.split('\n').slice(0, number - 1).reduce((sum, line) => sum + line.length + 1, 0);
            source.focus();
            source.setSelectionRange(offset, offset);
            return;
          }
          const doc = editor.state.doc;
          const line = doc.line(Math.min(number, doc.lines));
          editor.dispatch({ selection: { anchor: line.from }, scrollIntoView: true });
          editor.focus();
        });
        diagnostics.append(jump);
      }
    } catch (error) {
      if (version === runVersion) javaStatus.textContent = error.message;
    } finally {
      if (version === runVersion) run.disabled = false;
    }
  });

  function readExample(id) {
    const starter = loadedExample || editors.get('java')[2];
    try { return learnerKey ? localStorage.getItem(key(id)) ?? starter : starter; }
    catch { return starter; }
  }

  function render(hash) {
    const destination = hash.startsWith('#code/') ? hash.slice(6) : '';
    const example = destination === 'java/week01-main';
    const id = example ? 'java' : destination;
    panel.hidden = !editors.has(id);
    if (panel.hidden) {
      frame.removeAttribute('srcdoc');
      frame.hidden = true;
      if (active) runVersion++;
      editorVersion++;
      editor?.destroy();
      editor = undefined;
      active = undefined;
      return false;
    }
    if (active !== destination) {
      runVersion++;
      editorVersion++;
      editor?.destroy();
      active = destination;
      const [language, file] = editors.get(id);
      title.textContent = language + ' editor';
      filename.textContent = file;
      source.value = example && !drafts.has(destination)
        ? readExample(destination) : read(destination);
      source.hidden = false;
      const mountVersion = editorVersion;
      import('./editor-view.bundle.js').then(({ mountEditor }) => {
        if (mountVersion === editorVersion) editor = mountEditor(source, id, file, saveDraft);
      }).catch(() => {});
      java.hidden = id !== 'java';
      run.disabled = true;
      input.value = '';
      output.hidden = true;
      diagnostics.replaceChildren();
      javaStatus.textContent = id === 'java' ? 'Checking runner availability…' : '';
      const version = runVersion;
      if (id === 'java') availability.then(({ enabled }) => {
        if (version !== runVersion) return;
        run.disabled = !enabled;
        javaStatus.textContent = enabled ? 'Run a single Main.java file.' : user
          ? 'Java runner unavailable. You can download and run Main.java locally.'
          : 'Sign in to run Java.';
      });
      preview.hidden = !['html', 'css'].includes(id);
      frame.removeAttribute('srcdoc');
      frame.hidden = true;
      status.textContent = '';
    }
    for (const link of links.querySelectorAll('a')) {
      if (link.hash === hash) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    return true;
  };
  return render;
}
