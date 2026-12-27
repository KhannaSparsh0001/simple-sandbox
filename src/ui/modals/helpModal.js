/**
 * Help, Reactions & Lab Guide Modal: category tabs + live search filter.
 */
export function initHelpModal({ root }) {
  const guideModal = root.getElementById('guideModal');
  const guideSearch = root.getElementById('guideSearch');
  const guideCatTabs = root.getElementById('guideCatTabs');
  let activeGuideCategory = 'all';

  function filterGuide() {
    const q = guideSearch.value.trim().toLowerCase();
    root.querySelectorAll('#guideList .guide-group').forEach((group) => {
      const catMatch = activeGuideCategory === 'all' || group.dataset.gcat === activeGuideCategory;
      let visible = 0;
      group.querySelectorAll('.guide-item').forEach((item) => {
        const match = catMatch && (!q || item.textContent.toLowerCase().includes(q));
        item.style.display = match ? '' : 'none';
        if (match) visible++;
      });
      group.style.display = visible > 0 ? '' : 'none';
    });
  }

  root.getElementById('guideBtn').onclick = () => {
    guideSearch.value = '';
    activeGuideCategory = 'all';
    guideCatTabs?.querySelectorAll('.cat-tab').forEach((t) => t.classList.toggle('active', t.dataset.gcat === 'all'));
    filterGuide();
    guideModal.showModal();
    guideSearch.focus();
  };
  root.getElementById('guideClose').onclick = () => guideModal.close();
  guideModal.addEventListener('click', (e) => {
    if (e.target === guideModal) guideModal.close();
  });
  guideSearch.addEventListener('input', filterGuide);
  guideCatTabs?.querySelectorAll('.cat-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeGuideCategory = tab.dataset.gcat;
      guideCatTabs.querySelectorAll('.cat-tab').forEach((t) => t.classList.toggle('active', t === tab));
      filterGuide();
    });
  });
}
