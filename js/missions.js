// The six articles in the page are the only source for both reading modes.
(() => {
  'use strict';
  const grid = document.querySelector('#travail .mission-grid');
  if (!grid || !history.pushState) return;

  const t = (fr, en) => document.documentElement.lang === 'en' ? en : fr;
  const items = Array.from(grid.querySelectorAll('.mission-card'), card => {
    const [sector, topic] = card.querySelector('.mission-top .eyebrow').textContent.split(' / ');
    const [role, method, metrics] = Array.from(card.querySelectorAll('.detail-content p'), p => {
      const copy = p.cloneNode(true);
      copy.querySelector('strong').remove();
      return copy.textContent.trim();
    });
    return {
      id: card.id, sector, topic, role, method, metrics,
      num: card.querySelector('.mission-top span:last-child').textContent,
      title: card.querySelector('h3').innerHTML.replace('<br>', ' <br>'),
      brief: card.querySelector(':scope > p').textContent,
      impact: card.querySelector('.mission-impact p').textContent,
      tracking: card.querySelector('details').dataset
    };
  });
  if (!items.length || items.some(item => !item.id || !item.metrics)) return;

  const icon = path => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const arrow = icon('M4 12h16m-7-7 7 7-7 7');
  const copyIcon = icon('M9 15l6-6m-4-3 2-2a5 5 0 0 1 7 7l-2 2m-5 5-2 2a5 5 0 0 1-7-7l2-2');
  const overviewId = 'missions-index';
  const roleLabel = t('Mon rôle', 'My role');
  const metricsLabel = t('Indicateurs suivis', 'Key metrics');
  const copyLabel = t('Copier le lien', 'Copy link');
  const overviewLabel = t('Vue d’ensemble', 'Overview');
  const sectionLabel = t('Choisir une mission', 'Select a project');
  const subject = item => `<span class="case-num">${item.num}</span>
    <span><b>${item.sector}</b><small>${item.topic}</small></span>${arrow}`;

  // Line illustrations identify the subjects. They encode no campaign data.
  function motif(id) {
    const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join('');
    const shapes = {
      'mission-international': `<g transform="rotate(-26)">
        <circle r="66"/>${repeat(4, i => `<ellipse rx="${7+i*14}" ry="66"/>`)}
        ${repeat(5, i => `<ellipse cy="${i*24-48}" rx="${Math.sqrt(66**2-(i*24-48)**2)}" ry="${11-Math.abs(i-2)*2}"/>`)}
        <ellipse rx="94" ry="25" transform="rotate(46)" class="case-inlay"/>
        <circle cx="73" cy="16" r="5" fill="currentColor" class="case-inlay" transform="rotate(46)"/>
      </g>`,
      'mission-ecommerce': `<g transform="translate(-18 -18)">${repeat(8, i => `<circle r="${9+i*8}"/>`)}</g>
        <path class="case-inlay" fill="var(--brand-surface)" d="M-18-18 60 8 27 19 51 51 35 63 12 30-7 58Z"/>`,
      'mission-brand-lift': `${repeat(9, i => `<ellipse rx="68" ry="34" transform="rotate(${20*i})"/>`)}
        <circle r="18" class="case-inlay"/><circle r="6" fill="currentColor" class="case-inlay"/>`,
      'mission-whatsapp': `${repeat(5, i => `<path transform="translate(${i*6-18} ${i*6-18})"
        d="M-30-45h64a24 24 0 0 1 24 24v24a24 24 0 0 1-24 24H-6l-28 22V27a24 24 0 0 1-20-24v-24a24 24 0 0 1 24-24Z"/>`)}
        ${repeat(3, i => `<circle cx="${i*21-25}" cy="-15" r="4" class="case-inlay" fill="currentColor"/>`)}`,
      'mission-b2b': `${repeat(6, i => `<circle r="${15+i*10}"/>`)}
        <path class="case-inlay" d="M0 0 60-60M42-42v-15l18-18v15h15L57-42Z"/>
        <circle r="4" class="case-inlay" fill="currentColor"/>`,
      'mission-video': `${repeat(8, i => `<rect transform="rotate(-12) translate(${i*5-17} ${i*4-14})" x="-60" y="-42" width="120" height="84" rx="14"/>`)}
        <path class="case-inlay" d="M-7-15 26 6-7 26Z"/>`
    };
    return `<svg class="case-art" aria-hidden="true" viewBox="-96 -90 192 180" fill="none" stroke="currentColor">${shapes[id] || ''}</svg>`;
  }

  const reader = document.createElement('div');
  reader.className = 'case-reader';
  reader.innerHTML = `
    <div class="case-tools">
      <nav aria-label="${t('Mode de lecture', 'Reading mode')}">
        <a class="case-mode" href="#${items[0].id}">${icon('M3 4h18v16H3zM9 4v16')}${t('Par mission', 'By project')}</a>
        <a class="case-mode" href="#${overviewId}">${icon('M3 5h18M3 12h18M3 19h18')}${overviewLabel}</a>
      </nav>
      <button type="button" class="case-copy" aria-label="${copyLabel}" title="${copyLabel}">${copyIcon}<span>${copyLabel}</span></button>
    </div>
    <div class="case-feedback" role="status"></div>
    <input class="case-url" type="text" aria-label="${t('Lien à copier', 'Link to copy')}" readonly hidden>
    <div class="case-single">
      <nav class="case-nav" aria-label="${sectionLabel}">
        ${items.map(item => `<a href="#${item.id}">${subject(item)}</a>`).join('')}
      </nav>
      <select aria-label="${sectionLabel}">${items.map(item =>
        `<option value="${item.id}">${item.num} · ${item.sector}</option>`).join('')}
      </select>
      <div class="case-pages">
        ${items.map((item, index) => {
          const next = items[(index + 1) % items.length];
          const prev = items[(index + items.length - 1) % items.length];
          return `<article id="${item.id}" aria-labelledby="${item.id}-title" hidden>
            <header>
              ${motif(item.id)}
              <p class="eyebrow">${item.num} / ${item.sector} / ${item.topic}</p>
              <h3 id="${item.id}-title" tabindex="-1">${item.title}</h3>
              <p>${item.brief}</p>
            </header>
            <dl>
              <dt>${roleLabel}</dt><dd>${item.role}</dd>
              <dt>${t('Ma méthode', 'My approach')}</dt><dd>${item.method}</dd>
              <dt>${metricsLabel}</dt><dd>${item.metrics}</dd>
              <dt>${t('Valeur apportée', 'Value delivered')}</dt><dd>${item.impact}</dd>
            </dl>
            <footer>
              <a href="#${prev.id}" aria-label="${t('Mission précédente', 'Previous project')} · ${prev.sector}">${arrow}</a>
              <a href="#${next.id}">${t('Suivante', 'Next')} · ${next.sector} ${arrow}</a>
            </footer>
          </article>`;
        }).join('')}
      </div>
    </div>
    <table class="case-overview" id="${overviewId}" aria-label="${overviewLabel}" hidden>
      <thead><tr><th scope="col">${t('Mission', 'Project')}</th><th scope="col">${roleLabel}</th><th scope="col">${metricsLabel}</th></tr></thead>
      <tbody>${items.map(item => `<tr>
        <th scope="row"><a href="#${item.id}">${subject(item)}</a></th>
        <td data-label="${roleLabel}">${item.role}</td>
        <td data-label="${metricsLabel}">${item.metrics}</td>
      </tr>`).join('')}</tbody>
    </table>`;

  const find = selector => reader.querySelector(selector);
  const single = find('.case-single');
  const overview = find('.case-overview');
  const select = find('select');
  const [detailMode, overviewMode] = reader.querySelectorAll('.case-mode');
  const feedback = find('.case-feedback');
  const manual = find('.case-url');
  const language = document.querySelector('.site-header .language-switch');
  const originalHref = language?.getAttribute('href');
  const mark = (el, active) => active ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current');
  let active = items[0];
  let timer;

  for (const link of reader.querySelectorAll('.case-single a, .case-overview a')) {
    const item = items.find(row => link.hash === '#' + row.id);
    Object.assign(link.dataset, item.tracking);
  }

  function display(id) {
    const all = id === overviewId;
    if (!all) active = items.find(item => item.id === id) || items[0];
    single.hidden = all;
    overview.hidden = !all;
    detailMode.hash = active.id;
    mark(detailMode, !all);
    mark(overviewMode, all);
    select.value = active.id;
    for (const link of reader.querySelectorAll('.case-nav a')) {
      mark(link, link.hash === '#' + active.id);
    }
    for (const page of reader.querySelectorAll('article')) page.hidden = page.id !== active.id;
    feedback.textContent = '';
    manual.hidden = true;
    if (language) language.href = originalHref + (id ? '#' + id : '');
  }

  function go(id, focusTitle) {
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    display(id);
    if (focusTitle) find('article:not([hidden]) h3').focus({preventScroll:true});
    const top = reader.getBoundingClientRect().top;
    if (top < 0 || top > 80) reader.scrollIntoView({behavior:'instant'});
  }

  reader.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    go(link.hash.slice(1), !link.classList.contains('case-mode') && !!link.getClientRects().length);
  });
  // Use the same consent-aware navigation as the visible desktop links.
  select.addEventListener('change', () => {
    const links = reader.querySelectorAll('.case-nav a');
    links[select.selectedIndex]?.click();
  });

  find('.case-copy').addEventListener('click', async () => {
    const url = new URL(document.querySelector('link[rel="canonical"]')?.href || location.pathname, location.href);
    url.hash = overview.hidden ? active.id : overviewId;
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(url.href);
      manual.hidden = true;
      feedback.textContent = t('Lien copié', 'Link copied');
      timer = setTimeout(() => { feedback.textContent = ''; }, 2500);
    } catch {
      feedback.textContent = t('Copiez le lien ci-dessous.', 'Copy the link below.');
      manual.value = url.href;
      manual.hidden = false;
      manual.select();
    }
  });

  function restore() {
    const id = location.hash.slice(1);
    const isCase = id === overviewId || items.some(item => id === item.id);
    if (isCase || !id || id === 'travail') display(isCase ? id : '');
    if (language && !isCase) {
      const section = document.getElementById(id);
      language.setAttribute('href', originalHref + (section?.matches('main section') ? location.hash : ''));
    }
    if (isCase) reader.scrollIntoView({behavior:'instant'});
  }
  display('');
  grid.replaceWith(reader);
  window.addEventListener('hashchange', restore);
  restore();
})();
