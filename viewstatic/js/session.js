(() => {
  const SESSION_KEY = 'cours-en-ligne-session';
  const validRoles = new Set(['learner', 'teacher', 'admin']);
  const configuredBase = document.querySelector('meta[name="api-base-url"]')?.content || window.COURS_API_BASE_URL;
  const fallbackHost = window.location.hostname || 'localhost';
  const apiBaseUrl = (configuredBase || `${window.location.protocol === 'https:' ? 'https:' : 'http:'}//${fallbackHost}:3000/api`).replace(/\/$/, '');
  const demoAccounts = {
    'learner@cours-alygne.test': { name: 'Apprenant Démo', role: 'learner' },
    'teacher@cours-alygne.test': { name: 'Formateur Démo', role: 'teacher' },
    'admin@cours-alygne.test': { name: 'Administrateur Démo', role: 'admin' }
  };
  const roleHomes = {
    learner: '../learner/courses.html',
    teacher: '../teacher/courses.html',
    admin: '../admin/users.html'
  };

  const read = () => {
    try {
      const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
      return session && validRoles.has(session.user?.role) ? session : null;
    } catch {
      return null;
    }
  };

  const save = (session) => sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  const clear = () => sessionStorage.removeItem(SESSION_KEY);

  window.CoursEnLigneSession = { read, save, clear, apiBaseUrl };

  document.addEventListener('click', (event) => {
    const demoButton = event.target instanceof Element ? event.target.closest('[data-demo-email][data-demo-password]') : null;
    if (!demoButton) return;
    const email = document.querySelector('#email');
    const password = document.querySelector('#password');
    if (!email || !password) return;
    email.value = demoButton.dataset.demoEmail;
    password.value = demoButton.dataset.demoPassword;
    email.dispatchEvent(new Event('input', { bubbles: true }));
    password.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#login-form button[type="submit"]')?.focus();
  });

  const form = document.querySelector('#login-form');
  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const message = form.querySelector('.auth-message');
      const formData = new FormData(form);
      const originalLabel = button.textContent;
      button.disabled = true;
      button.textContent = 'Connexion…';
      button.setAttribute('aria-busy', 'true');
      message.hidden = true;
      message.textContent = '';

      try {
        const email = String(formData.get('email') || '').trim().toLowerCase();
        const demoUser = demoAccounts[email];
        if (demoUser && formData.get('password') === 'Password123!') {
          save({
            demo: true,
            user: { ...demoUser, email, email_verified: true, phone: '' }
          });
          window.location.replace(new URL(roleHomes[demoUser.role], window.location.href).href);
          return;
        }

        const response = await fetch(`${apiBaseUrl}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: formData.get('email'), password: formData.get('password') })
        });
        const result = await response.json().catch(() => null);
        const data = result?.data;
        if (!response.ok || !result?.success || !validRoles.has(data?.user?.role)) {
          throw new Error(result?.error?.message || 'Vérifiez votre adresse email et votre mot de passe.');
        }

        save({
          user: data.user,
          accessToken: data.access_token,
          refreshToken: data.refresh_token,
          apiBaseUrl
        });
        window.location.replace(new URL(roleHomes[data.user.role], window.location.href).href);
      } catch (error) {
        message.textContent = error instanceof TypeError
          ? 'Le service de connexion est momentanément indisponible. Réessayez dans quelques instants.'
          : error.message;
        message.hidden = false;
      } finally {
        button.disabled = false;
        button.textContent = originalLabel;
        button.removeAttribute('aria-busy');
      }
    });
  }

  document.addEventListener('click', async (event) => {
    const link = event.target instanceof Element ? event.target.closest('.sidebar-logout, .logout-link') : null;
    if (!link) return;
    event.preventDefault();
    const session = read();
    clear();
    if (session?.refreshToken) {
      try {
        await fetch(`${session.apiBaseUrl || apiBaseUrl}/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: session.refreshToken })
        });
      } catch {
        // La session locale est déjà supprimée ; la navigation peut continuer.
      }
    }
    window.location.replace(link.href);
  });
})();
