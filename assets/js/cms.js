/**
 * cms.js — CMS rendering engine
 * Deps (load before this via CDN):
 *   marked.min.js   → window.marked
 *   js-yaml.min.js  → window.jsyaml
 */

/* ═══════════════════════════════════════════════════
   UTILITIES
═══════════════════════════════════════════════════ */

const CMS = {

  /** Parse YAML frontmatter from a markdown string */
  parse(rawText) {
    const match = rawText.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!match) return { data: {}, content: rawText };
    let data = {};
    try { data = window.jsyaml.load(match[1]) || {}; }
    catch(e) { console.error('YAML parse error', e); }
    return { data, content: match[2] };
  },

  /** Human-readable date from ISO string */
  formatDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString('en-GB', {
        year: 'numeric', month: 'long', day: 'numeric'
      });
    } catch { return iso; }
  },

  /** Get URL query param */
  param(name) {
    return new URLSearchParams(window.location.search).get(name);
  },

  /** Category badge CSS class */
  badgeClass(category = '') {
    const map = {
      tax:'badge-tax', taxation:'badge-tax',
      finance:'badge-finance',
      update:'badge-update',
      policy:'badge-policy', regulation:'badge-policy',
      accounting:'badge-finance', strategy:'badge-finance',
    };
    return map[category.toLowerCase()] || 'badge-policy';
  },

  /** Thumb icon per collection */
  thumbIcon(collection) {
    const icons = {
      articles:'fa-file-invoice-dollar',
      opinions:'fa-lightbulb',
      news:'fa-newspaper',
    };
    return icons[collection] || 'fa-file';
  },

  /** Detail page path per collection */
  detailPage(collection) {
    const pages = {
      articles:'article-detail.html',
      opinions:'opinion-detail.html',
      news:'news-detail.html',
    };
    return pages[collection] || '#';
  },

  /** Truncate to n chars */
  truncate(str = '', n = 160) {
    return str.length > n ? str.slice(0, n).trimEnd() + '…' : str;
  },

  /* ═══════════════════════════════════════════════
     LIST PAGE — fetch manifest + render cards
  ════════════════════════════════════════════════ */

  async renderList({ collection, gridId, perPage = 9 }) {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    grid.innerHTML = '<div class="state-loading"></div>';

    let items = [];
    try {
      const res = await fetch(`/content/${collection}/index.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      items = await res.json();
    } catch(e) {
      grid.innerHTML = `<div class="state-error">
        <i class="fa-solid fa-triangle-exclamation"></i>
        Failed to load content. Please try again later.
      </div>`;
      return;
    }

    if (!items.length) {
      grid.innerHTML = '<div class="state-empty">No content published yet.</div>';
      return;
    }

    // Active filter (if filter tabs exist on page)
    const activeFilter = document.querySelector('.filter-tab.active')?.dataset.filter || 'all';
    const filtered = activeFilter === 'all'
      ? items
      : items.filter(i => (i.category || i.topic || '').toLowerCase() === activeFilter.toLowerCase());

    // Pagination
    let page = parseInt(CMS.param('page') || '1', 10);
    const totalPages = Math.ceil(filtered.length / perPage);
    page = Math.min(Math.max(1, page), totalPages || 1);
    const slice = filtered.slice((page - 1) * perPage, page * perPage);

    grid.innerHTML = slice.map(item =>
      CMS.buildCard(item, collection)
    ).join('');

    // Reveal animation
    requestAnimationFrame(() => {
      grid.querySelectorAll('.content-card').forEach((el, i) => {
        el.style.transitionDelay = `${i * 60}ms`;
        el.classList.add('reveal');
        setTimeout(() => el.classList.add('visible'), 10);
      });
    });

    // Render pagination
    CMS.renderPagination({ total: totalPages, current: page,
      collection, gridId, perPage });
  },

  /** Build a single card HTML string */
  buildCard(item, collection) {
    const href = `${CMS.detailPage(collection)}?slug=${encodeURIComponent(item.slug)}`;
    const thumb = item.featured_image
      ? `<img src="${item.featured_image}" alt="${item.title || ''}" loading="lazy"/>`
      : `<i class="fa-solid ${CMS.thumbIcon(collection)} card-thumb-icon"></i>`;
    const badge = item.category || item.topic || '';
    const tags  = Array.isArray(item.tags) && item.tags.length
      ? `<div class="card-tags">${item.tags.slice(0,3).map(t =>
          `<span class="tag">${t}</span>`).join('')}</div>`
      : '';
    // Opinion cards show pull-quote
    const body = collection === 'opinions' && item.quote
      ? `<blockquote class="opinion-card-quote">${CMS.truncate(item.quote, 180)}</blockquote>`
      : `<p class="card-excerpt">${CMS.truncate(item.excerpt || '', 160)}</p>`;

    return `
    <article class="content-card reveal" onclick="location.href='${href}'">
      <div class="card-thumb">
        ${thumb}
        ${badge ? `<span class="card-thumb-badge">${badge}</span>` : ''}
      </div>
      <div class="card-body">
        <div class="card-meta">
          <span class="card-cat">${badge}</span>
          <span class="card-dot"></span>
          <span class="card-date">${CMS.formatDate(item.date)}</span>
        </div>
        <h3 class="card-title">${item.title || 'Untitled'}</h3>
        ${body}
        ${tags}
        <span class="card-read-more">
          Read ${collection === 'news' ? 'news' : collection === 'opinions' ? 'opinion' : 'article'}
          <i class="fa-solid fa-arrow-right"></i>
        </span>
      </div>
    </article>`;
  },

  /** Render pagination buttons */
  renderPagination({ total, current, collection, gridId, perPage }) {
    const el = document.getElementById('pagination');
    if (!el || total <= 1) { if(el) el.innerHTML=''; return; }

    let html = '';
    if (current > 1)
      html += `<button class="page-btn" onclick="CMS.goPage(${current-1},'${collection}','${gridId}',${perPage})">
        <i class="fa-solid fa-chevron-left"></i></button>`;
    for (let i = 1; i <= total; i++) {
      html += `<button class="page-btn${i===current?' active':''}"
        onclick="CMS.goPage(${i},'${collection}','${gridId}',${perPage})">${i}</button>`;
    }
    if (current < total)
      html += `<button class="page-btn" onclick="CMS.goPage(${current+1},'${collection}','${gridId}',${perPage})">
        <i class="fa-solid fa-chevron-right"></i></button>`;

    el.innerHTML = `<div class="pagination">${html}</div>`;
  },

  goPage(page, collection, gridId, perPage) {
    const url = new URL(window.location.href);
    url.searchParams.set('page', page);
    history.pushState({}, '', url);
    CMS.renderList({ collection, gridId, perPage });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  /* ═══════════════════════════════════════════════
     DETAIL PAGE — fetch .md + render full content
  ════════════════════════════════════════════════ */

  async renderDetail({ collection, titleId, metaId, bodyId, coverWrapperId }) {
    const slug = CMS.param('slug');
    if (!slug) { window.location.href = `/${collection.slice(0,-1)}.html`; return; }

    const setEl = (id, html) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = html;
    };

    setEl(bodyId, '<div class="state-loading"></div>');

    try {
      const res = await fetch(`/content/${collection}/${slug}.md`);
      if (!res.ok) throw new Error('Not found');
      const raw = await res.text();
      const { data, content } = CMS.parse(raw);

      // <title>
      document.title = `${data.title || 'Article'} — Wafa Abbas`;

      // Breadcrumb category
      const catEl = document.getElementById('detail-cat');
      if (catEl) catEl.textContent = data.category || data.topic || '';

      // Title
      setEl(titleId, data.title || 'Untitled');

      // Meta row
      const source = data.source
        ? `<span><i class="fa-solid fa-link"></i> ${data.source}</span>` : '';
      setEl(metaId, `
        <span><i class="fa-regular fa-calendar"></i> ${CMS.formatDate(data.date)}</span>
        <span><i class="fa-solid fa-user"></i> ${data.author || 'Wafa A. F. Abbas'}</span>
        ${source}
      `);

      // Featured image
      const coverWrap = document.getElementById(coverWrapperId);
      if (coverWrap) {
        coverWrap.innerHTML = data.featured_image
          ? `<img class="detail-cover" src="${data.featured_image}" alt="${data.title || ''}" loading="lazy"/>`
          : '';
      }

      // Opinion pull-quote (before body)
      const quoteEl = document.getElementById('detail-quote');
      if (quoteEl && data.quote) {
        quoteEl.innerHTML = `<blockquote class="opinion-card-quote" style="font-size:1.05rem;margin-bottom:32px;">${data.quote}</blockquote>`;
      }

      // Tags (sidebar)
      const tagsEl = document.getElementById('detail-tags');
      if (tagsEl && Array.isArray(data.tags) && data.tags.length) {
        tagsEl.innerHTML = data.tags.map(t => `<span class="tag">${t}</span>`).join(' ');
      }

      // Source link (sidebar, news only)
      const sourceEl = document.getElementById('detail-source');
      if (sourceEl && data.source_url) {
        sourceEl.innerHTML = `<a href="${data.source_url}" target="_blank" rel="noopener" class="btn btn-outline" style="font-size:.78rem;padding:8px 14px;">
          <i class="fa-solid fa-external-link"></i> View original source
        </a>`;
      }

      // Markdown body
      marked.setOptions({ breaks: true, gfm: true });
      setEl(bodyId, `<div class="md-body">${marked.parse(content)}</div>`);

    } catch(e) {
      setEl(bodyId, `<div class="state-error">
        <i class="fa-solid fa-triangle-exclamation"></i>
        Content not found. <a href="javascript:history.back()" style="color:var(--accent);">Go back</a>
      </div>`);
    }
  },

  /* ═══════════════════════════════════════════════
     FILTER TABS (list pages)
  ════════════════════════════════════════════════ */

  initFilters(collection, gridId) {
    document.querySelectorAll('.filter-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const url = new URL(window.location.href);
        const f = btn.dataset.filter;
        f === 'all' ? url.searchParams.delete('filter') : url.searchParams.set('filter', f);
        url.searchParams.delete('page');
        history.pushState({}, '', url);
        CMS.renderList({ collection, gridId });
      });
    });

    // Restore filter from URL
    const saved = CMS.param('filter');
    if (saved) {
      const btn = document.querySelector(`.filter-tab[data-filter="${saved}"]`);
      if (btn) {
        document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      }
    }
  },

  /* ═══════════════════════════════════════════════
     HOMEPAGE — render 3 latest items per collection
  ════════════════════════════════════════════════ */

  async renderHomepageSection({ collection, gridId, limit = 3 }) {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    try {
      const res  = await fetch(`/content/${collection}/index.json`);
      const items = await res.json();
      grid.innerHTML = items.slice(0, limit).map(item =>
        CMS.buildCard(item, collection)
      ).join('');
      requestAnimationFrame(() => {
        grid.querySelectorAll('.content-card').forEach((el,i) => {
          el.style.transitionDelay = `${i*80}ms`;
          el.classList.add('reveal');
          setTimeout(() => el.classList.add('visible'), 10);
        });
      });
    } catch(e) {
      grid.innerHTML = '<div class="state-empty">No content yet.</div>';
    }
  }
};