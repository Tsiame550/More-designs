/* Unified creation actions share the existing file creation workflows. */
(function () {
  "use strict";
  document.getElementById("workspace-view-more").addEventListener("click", () => {
    setSection("drafts", document.getElementById("workspace-all-work"));
  });
  const dialog = document.getElementById("workspace-create-dialog");
  const navToggle = document.getElementById("workspace-nav-toggle");
  function closeNavigation() {
    document.body.classList.remove("workspace-nav-open");
    navToggle.setAttribute("aria-expanded", "false");
  }
  navToggle.addEventListener("click", () => {
    const open = document.body.classList.toggle("workspace-nav-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  document.querySelector("#sidebar").addEventListener("click", (event) => {
    if (event.target.closest(".sb-item, .tool-tab")) closeNavigation();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNavigation();
  });
  const actions = document.querySelector(".workspace-actions");
  const options = document.getElementById("workspace-create-options");
  const start = document.getElementById("workspace-webworks-start");
  const title = document.getElementById("workspace-create-title");
  const close = document.getElementById("workspace-create-close");
  const back = document.getElementById("workspace-create-back");
  const blank = document.getElementById("workspace-create-blank");
  const choice = document.getElementById("workspace-template-choice");
  const preview = document.getElementById("workspace-template-preview");
  const image = document.getElementById("workspace-template-image");
  const description = document.getElementById("workspace-template-description");
  const status = document.getElementById("workspace-template-status");
  const retry = document.getElementById("workspace-template-retry");
  const use = document.getElementById("workspace-template-use");
  let templates = [], catalogRequest, creating = false;

  function showApps() {
    options.hidden = false;
    start.hidden = true;
    title.textContent = "Create a project";
  }

  function showPreview() {
    const template = templates.find(item => String(item.id) === choice.value);
    use.disabled = !template || creating;
    preview.hidden = !template;
    image.hidden = !template?.preview_url;
    image.removeAttribute("src");
    if (template?.preview_url) {
      image.src = new URL(template.preview_url, AccountPages.apiBase() + "/").href;
      image.alt = "Preview of " + template.name;
    }
    description.textContent = template?.description || "";
    description.hidden = !description.textContent;
  }

  async function loadTemplates() {
    choice.disabled = true;
    choice.replaceChildren(new Option("Choose a template", ""));
    templates = [];
    showPreview();
    retry.hidden = true;
    status.textContent = "Loading templates…";
    catalogRequest = new AbortController();
    const request = catalogRequest;
    try {
      const response = await fetch(AccountPages.apiBase() + "/templates", { signal: request.signal });
      if (!response.ok) throw new Error("Catalog unavailable");
      const data = await response.json();
      if (request.signal.aborted) return;
      templates = data.templates || [];
      for (const template of templates) {
        choice.add(new Option(template.name + (template.category ? " · " + template.category : ""), template.id));
      }
      choice.disabled = !templates.length;
      status.textContent = templates.length ? "" : "No templates are available.";
    } catch (_) {
      if (request.signal.aborted) return;
      status.textContent = "Couldn’t load templates.";
      retry.hidden = false;
    }
  }

  function showWebworks() {
    options.hidden = true;
    start.hidden = false;
    title.textContent = "Start a website design";
    back.focus();
    loadTemplates();
  }

  options.appendChild(actions.cloneNode(true));
  document.querySelectorAll("[data-workspace-create]").forEach(button => {
    button.addEventListener("click", () => { showApps(); dialog.showModal(); });
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog && !creating) dialog.close();
  });
  dialog.addEventListener("cancel", event => {
    if (creating) event.preventDefault();
  });
  dialog.addEventListener("close", () => catalogRequest?.abort());
  back.addEventListener("click", () => {
    catalogRequest?.abort();
    showApps();
    options.querySelector('[data-create-kind="design"]').focus();
  });
  blank.addEventListener("click", () => { dialog.close(); openNewFile(); });
  retry.addEventListener("click", loadTemplates);
  choice.addEventListener("change", () => { status.textContent = ""; showPreview(); });
  image.addEventListener("error", () => { image.hidden = true; });
  use.addEventListener("click", async () => {
    if (creating || !choice.value) return;
    creating = true;
    close.disabled = back.disabled = blank.disabled = choice.disabled = use.disabled = true;
    status.textContent = "Preparing your design…";
    try {
      const result = await AccountPages.api("/templates/" + encodeURIComponent(choice.value) + "/use", "POST", {});
      location.href = MoreProjects.href(result.file);
    } catch (error) {
      status.textContent = error.message || "Couldn’t start your design. Try again.";
      creating = false;
      close.disabled = back.disabled = blank.disabled = choice.disabled = use.disabled = false;
      use.focus();
    }
  });

  document.querySelectorAll("[data-create-kind]").forEach(button => {
    button.addEventListener("click", () => {
      const kind = button.dataset.createKind;
      if (kind === "design") {
        if (!dialog.open) dialog.showModal();
        showWebworks();
        return;
      }
      dialog.close();
      if (kind === "studio") openNewStudioDesign();
      else createToolFile(kind, {
        photolab: "Untitled photo",
        writer: "Untitled document",
        codebridge: "Untitled snippet",
      }[kind], button);
    });
  });
})();
