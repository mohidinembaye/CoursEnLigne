(() => {
  const script = document.currentScript;
  const appRoot = new URL('../', script.src);
  const path = window.location.pathname;
  const session = window.CoursEnLigneSession?.read();
  const user = session?.user;
  const roleHomes = {
    learner: new URL('learner/courses.html', appRoot).href,
    teacher: new URL('teacher/courses.html', appRoot).href,
    admin: new URL('admin/users.html', appRoot).href
  };
  if (!user || !roleHomes[user.role]) {
    window.location.replace(new URL('auth/login.html', appRoot).href);
    return;
  }
  const role = user.role;
  const currentArea = path.includes('/learner/') ? 'learner'
    : path.includes('/teacher/') ? 'teacher'
      : path.includes('/admin/') ? 'admin' : null;
  if (currentArea && currentArea !== role) {
    window.location.replace(roleHomes[role]);
    return;
  }
  const icon = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12Z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h7"/>',
    bookmark: '<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z"/>',
    edit: '<path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15l-1 5Z"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v2"/>',
    shield: '<path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 3.5-6 8-6s7.2 2 8 6"/>',
    devices: '<rect x="3" y="4" width="13" height="12" rx="2"/><path d="M7 20h5m-2-4v4m8-10h5v10h-8v-5"/>',
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V10Z"/>',
    logout: '<path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>',
    sparkle: '<path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z"/>'
  };
  const learnerItems = [
    { label: 'Catalogue des cours', path: 'learner/courses.html', icon: 'book' },
    { label: 'Mes inscriptions', path: 'learner/my-enrollments.html', icon: 'bookmark' }
  ];
  const teacherItems = [
    { label: 'Mes cours', path: 'teacher/courses.html', icon: 'book' },
    { label: 'Créer un cours', path: 'teacher/course-editor.html', icon: 'edit' },
    { label: 'Inscriptions', path: 'teacher/enrollments.html', icon: 'users' }
  ];
  const adminItems = [
    { label: 'Utilisateurs', path: 'admin/users.html', icon: 'users' },
    { label: 'Fiches & audit', path: 'admin/user-detail.html', icon: 'shield' }
  ];
  const roleItems = { learner: learnerItems, teacher: teacherItems, admin: adminItems }[role];

  const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon[name] || icon.sparkle}</svg>`;
  const sidebar = document.createElement('aside');
  sidebar.className = 'app-sidebar';
  sidebar.id = 'app-sidebar';
  sidebar.setAttribute('aria-label', 'Navigation de l’application');
  sidebar.innerHTML = `
    <a class="sidebar-brand" href="${new URL('index.html', appRoot).href}">
      <span class="sidebar-brand__mark">CE</span>
      <span><strong>Cours En Ligne</strong><small>VOTRE ESPACE DE FORMATION</small></span>
    </a>
    <nav class="sidebar-nav" aria-label="Navigation de l’espace">
      <section class="sidebar-group">${roleItems.map(item => {
        const href = new URL(item.path, appRoot).href;
        const current = window.location.pathname === new URL(item.path, appRoot).pathname;
        return `<a class="sidebar-link${current ? ' is-active' : ''}" href="${href}"${current ? ' aria-current="page"' : ''}>${svg(item.icon)}<span>${item.label}</span>${current ? '<i aria-hidden="true"></i>' : ''}</a>`;
      }).join('')}</section>
    </nav>
    <a class="sidebar-home" href="${new URL('index.html', appRoot).href}">${svg('home')}<span>Accueil du portail</span></a>
    <a class="sidebar-logout" href="${new URL('auth/login.html', appRoot).href}">${svg('logout')}<span>Déconnexion</span></a>`;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'sidebar-toggle';
  toggle.setAttribute('aria-label', 'Ouvrir le menu');
  toggle.setAttribute('aria-controls', 'app-sidebar');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';

  const overlay = document.createElement('button');
  overlay.type = 'button';
  overlay.className = 'sidebar-overlay';
  overlay.setAttribute('aria-label', 'Fermer le menu');

  const headerInner = document.querySelector('.site-header__inner');
  if (headerInner) headerInner.insertBefore(toggle, headerInner.firstChild);
  const identityName = document.querySelector('.menu__identity-name');
  const identityMail = document.querySelector('.menu__identity-mail');
  const avatars = document.querySelectorAll('.header-menus .avatar');
  if (identityName) identityName.textContent = user.name || 'Mon compte';
  if (identityMail) identityMail.textContent = user.email || '';
  document.querySelectorAll('[data-session-name]').forEach(field => { field.value = user.name || ''; });
  document.querySelectorAll('[data-session-email]').forEach(field => { field.value = user.email || ''; });
  document.querySelectorAll('[data-session-phone]').forEach(field => { field.value = user.phone || ''; });
  document.querySelectorAll('[data-session-role]').forEach(field => {
    field.value = { learner: 'Apprenant', teacher: 'Formateur', admin: 'Administrateur' }[role];
  });
  const verification = document.querySelector('[data-session-verified]');
  if (verification) {
    verification.textContent = user.email_verified ? 'Adresse vérifiée' : 'Adresse à vérifier';
    verification.classList.toggle('badge--ok', Boolean(user.email_verified));
    verification.classList.toggle('badge--warn', !user.email_verified);
  }
  if (avatars.length) {
    const initials = (user.name || user.email || 'CE').trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toLocaleUpperCase('fr')).join('');
    avatars.forEach(avatar => { avatar.textContent = initials || 'CE'; });
  }
  document.body.insertBefore(sidebar, document.body.firstChild);
  document.body.appendChild(overlay);
  document.body.classList.add('has-app-sidebar', `role-${role}`);

  const close = () => {
    document.body.classList.remove('sidebar-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Ouvrir le menu');
  };
  toggle.addEventListener('click', () => {
    const isOpen = document.body.classList.toggle('sidebar-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
  });
  overlay.addEventListener('click', close);
  sidebar.querySelectorAll('a').forEach(link => link.addEventListener('click', close));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
})();
