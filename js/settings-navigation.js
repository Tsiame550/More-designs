/* Keep the main settings navigation compact without changing setting controls. */
document.addEventListener('DOMContentLoaded', function initializeSettingsNavigation() {
  const search = document.getElementById('settings-search');
  const nav = document.getElementById('settings-nav');
  if (!search || !nav) return;
  const categories = [...nav.querySelectorAll('.settings-category')];
  const empty = document.createElement('p');
  empty.className = 'settings-hint';
  empty.textContent = 'No settings found. Try another name.';
  empty.setAttribute('role', 'status');
  empty.hidden = true;
  search.after(empty);
  let previousOpen = null;

  // Search destination names and category names; restore browsing on clear.
  search.addEventListener('input', function filterSettings() {
    const query = search.value.trim().toLowerCase();
    if (query && !previousOpen) previousOpen = categories.map(category => category.open);
    categories.forEach(function filterCategory(category, index) {
      const categoryMatches = category.querySelector('summary').textContent.toLowerCase().includes(query);
      let matches = 0;
      category.querySelectorAll('.settings-nav-item').forEach(function filterDestination(item) {
        item.hidden = !!query && !categoryMatches && !item.textContent.toLowerCase().includes(query);
        if (!item.hidden) matches++;
      });
      category.hidden = matches === 0;
      category.open = query ? matches > 0 : (previousOpen?.[index] ?? category.open);
    });
    empty.hidden = categories.some(category => !category.hidden);
    if (!query) previousOpen = null;
  });

  // Selecting a destination leaves only its category expanded.
  nav.addEventListener('click', function compactSelectedCategory(event) {
    const item = event.target.closest('.settings-nav-item[data-panel]');
    if (!item || search.value.trim()) return;
    categories.forEach(function updateCategory(category) {
      category.open = category.contains(item);
    });
  });
});
