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

export function connectCodeEditors(learnerKey) {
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
  let active;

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
    const starter = editors.get(id)[2];
    if (drafts.has(id)) return drafts.get(id);
    try {
      return learnerKey ? localStorage.getItem(key(id)) ?? starter : starter;
    } catch {
      return starter;
    }
  }

  source.addEventListener('input', () => {
    drafts.set(active, source.value);
    try {
      if (learnerKey) localStorage.setItem(key(active), source.value);
      status.textContent = learnerKey ? 'Draft saved in this browser.' : 'Draft kept for this session.';
    } catch {
      status.textContent = 'Draft kept for this session.';
    }
  });

  panel.querySelector('[data-download-source]').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([source.value], { type: 'text/plain;charset=utf-8' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = editors.get(active)[1];
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  preview.addEventListener('click', () => {
    const policy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'">';
    const css = read('css').replace(/<\/style/gi, '<\\/style');
    frame.srcdoc = policy + '<style>' + css + '</style>' + read('html');
    frame.hidden = false;
  });

  return hash => {
    const id = hash.startsWith('#code/') ? hash.slice(6) : '';
    panel.hidden = !editors.has(id);
    if (panel.hidden) {
      frame.removeAttribute('srcdoc');
      frame.hidden = true;
      active = undefined;
      return false;
    }
    if (active !== id) {
      active = id;
      const [language, file] = editors.get(id);
      title.textContent = language + ' editor';
      filename.textContent = file;
      source.value = read(id);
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
}
