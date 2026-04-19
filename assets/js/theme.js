/* theme.js — theme toggle, lang toggle, navbar, scroll reveal */

(function () {
  const html = document.documentElement;

  /* ─ Theme ─ */
  function applyTheme(t) {
    html.setAttribute('data-theme', t);
    const icon = document.getElementById('themeIcon');
    if (icon) icon.className = t === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    localStorage.setItem('wafa-theme', t);
  }
  applyTheme(localStorage.getItem('wafa-theme') || 'dark');
  document.getElementById('themeBtn')?.addEventListener('click', () => {
    applyTheme(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  /* ─ Language ─ */
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      html.setAttribute('data-lang', btn.dataset.l);
      document.querySelectorAll('.lang-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.l === btn.dataset.l));
    });
  });

  /* ─ Navbar scroll ─ */
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar?.classList.toggle('scrolled', window.scrollY > 20);
    // active nav link
    document.querySelectorAll('.nav-links a').forEach(a => {
      a.classList.toggle('active',
        window.location.pathname.includes(a.getAttribute('href')?.replace('/','') || '__none__'));
    });
  }, { passive: true });

  /* ─ Hamburger ─ */
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');
  hamburger?.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobileNav?.classList.toggle('open');
  });
  window.closeMobile = () => {
    hamburger?.classList.remove('open');
    mobileNav?.classList.remove('open');
  };

  /* ─ Scroll Reveal ─ */
  const ro = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); ro.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => ro.observe(el));

  /* ─ Smooth scroll ─ */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const t = document.querySelector(a.getAttribute('href'));
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth' }); }
    });
  });
})();