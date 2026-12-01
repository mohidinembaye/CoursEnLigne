(() => {
  const search = document.querySelector('#course-search');
  const cards = [...document.querySelectorAll('.course-card')];
  const filters = [...document.querySelectorAll('.course-filter')];
  const count = document.querySelector('#catalog-count');
  const empty = document.querySelector('#course-empty');
  if (!search || !cards.length || !count || !empty) return;

  let activeCategory = 'all';
  const normalize = (value) => value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .trim();

  const updateCatalog = () => {
    const query = normalize(search.value);
    let visibleCount = 0;

    cards.forEach((card, index) => {
      const matchesCategory = activeCategory === 'all' || card.dataset.category === activeCategory;
      const matchesQuery = normalize(`${card.dataset.search} ${card.textContent}`).includes(query);
      const shouldShow = matchesCategory && matchesQuery;
      const wasHidden = card.hidden;
      card.hidden = !shouldShow;
      if (!shouldShow) return;

      visibleCount += 1;
      if (wasHidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof card.animate === 'function') {
        card.animate(
          [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 280, delay: index * 45, easing: 'cubic-bezier(.2,.7,.2,1)' }
        );
      }
    });

    count.textContent = `${visibleCount} cours affiché${visibleCount !== 1 ? 's' : ''}`;
    empty.hidden = visibleCount !== 0;
  };

  search.addEventListener('input', updateCatalog);
  filters.forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.filter;
      filters.forEach((filter) => {
        const selected = filter === button;
        filter.classList.toggle('is-active', selected);
        filter.setAttribute('aria-pressed', String(selected));
      });
      updateCatalog();
    });
  });
})();
