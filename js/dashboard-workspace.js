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
  document.getElementById("workspace-create-options").appendChild(actions.cloneNode(true));
  document.querySelectorAll("[data-workspace-create]").forEach((button) => {
    button.addEventListener("click", () => dialog.showModal());
  });
  document.getElementById("workspace-create-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.querySelectorAll("[data-create-kind]").forEach((button) => {
    button.addEventListener("click", () => {
      dialog.close();
      const kind = button.dataset.createKind;
      if (kind === "design") openNewFile();
      else if (kind === "studio") openNewStudioDesign();
      else
        createToolFile(
          kind,
          {
            photolab: "Untitled photo",
            writer: "Untitled document",
            codebridge: "Untitled snippet",
          }[kind],
          button,
        );
    });
  });
})();
