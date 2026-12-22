/**
 * Page Rendering & Hash Navigation
 */
document.addEventListener('DOMContentLoaded', () => {
  const hamburger = document.querySelector('.hamburger-menu');
  const nav = document.querySelector('nav');
  const navLinks = nav.querySelectorAll('a');
  const pageContent = document.getElementById('pageContent');
  const content = window.SITE_CONTENT;

  hamburger.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    nav.classList.toggle('active');
  });

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      if (nav.classList.contains('active')) {
        nav.classList.remove('active');
      }
    });
  });

  function renderAbout() {
    const { image, imageAlt, paragraphs, cvPdf } = content.about;
    return `
      <section class="about-section">
        <div class="about-img">
          <img src="${image}" alt="${imageAlt}">
        </div>
        <div class="about-text">
          <p>
            ${paragraphs.join('<br><br>')}
            <br><br>
            <a href="${cvPdf}" target="_blank" rel="noopener noreferrer" class="cv-link">CV</a>
          </p>
        </div>
      </section>`;
  }

  function renderPaperMedia(paper) {
    if (paper.images && paper.images.length > 1) {
      paper.images.forEach((img) => {
        const preload = new Image();
        preload.src = img.src;
      });
      const first = paper.images[0];
      const tabs = paper.images
        .map(
          (img, idx) => `
            <button
              type="button"
              class="figure-tab${idx === 0 ? ' active' : ''}"
              data-src="${img.src}"
              data-alt="${paper.title} - ${img.label}"
              role="tab"
              aria-selected="${idx === 0 ? 'true' : 'false'}"
            >${img.label}</button>`
        )
        .join('');

      return `
        <div class="research-img research-gallery">
          <img src="${first.src}" alt="${paper.title} - ${first.label}" class="gallery-img" title="Click to cycle panels">
          <div class="figure-switcher" role="tablist" aria-label="Figure panels">${tabs}</div>
        </div>`;
    }

    return `
      <div class="research-img">
        <img src="${paper.image}" alt="${paper.title}">
      </div>`;
  }

  function renderResearch() {
    const items = content.workingPapers
      .map((paper) => {
        const titleLinkAttrs = paper.pdf
          ? `href="${paper.pdf}" target="_blank" rel="noopener noreferrer"`
          : '';
        const authorsHtml = paper.authors
          ? `<p><em>${paper.authors}</em></p>`
          : '';
        const paperBtnHtml = paper.pdf
          ? `<a href="${paper.pdf}" target="_blank" rel="noopener noreferrer" class="cv-link">Paper</a>`
          : '';

        return `
          <div class="research-item">
            ${renderPaperMedia(paper)}
            <div class="research-content">
              <h3><a ${titleLinkAttrs} class="paper-link">${paper.title}</a></h3>
              ${authorsHtml}
              <p>${paper.abstract}</p>
              ${paperBtnHtml}
            </div>
          </div>`;
      })
      .join('<hr>');

    return `
      <section class="research-section">
        <h2 class="section-heading">Working Papers</h2>
        ${items}
      </section>`;
  }

  function renderMedia() {
    const items = (content.media || [])
      .map((item) => {
        const metaParts = [item.outlet, item.date, item.byline].filter(Boolean);
        const metaHtml = metaParts.length
          ? `<p class="media-meta"><span class="media-outlet">${item.outlet}</span>${
              item.date ? ` &middot; ${item.date}` : ''
            }${item.byline ? ` &middot; <em>${item.byline}</em>` : ''}</p>`
          : '';
        const titleHtml = item.url
          ? `<h3><a href="${item.url}" target="_blank" rel="noopener noreferrer" class="paper-link">${item.title}</a></h3>`
          : `<h3>${item.title}</h3>`;
        const articleBtn = item.url
          ? `<a href="${item.url}" target="_blank" rel="noopener noreferrer" class="cv-link">Article</a>`
          : '';
        const paperBtn = item.paperUrl
          ? `<a href="${item.paperUrl}" target="_blank" rel="noopener noreferrer" class="cv-link">Related Paper</a>`
          : '';
        const actionsHtml =
          articleBtn || paperBtn
            ? `<div class="media-actions">${articleBtn}${paperBtn}</div>`
            : '';

        return `
          <div class="media-item">
            ${metaHtml}
            ${titleHtml}
            <p class="media-desc">${item.description}</p>
            ${actionsHtml}
          </div>`;
      })
      .join('<hr>');

    return `
      <section class="media-section">
        <h2 class="section-heading">Media</h2>
        ${items}
      </section>`;
  }

  function renderWorkshops() {
    const items = content.workshops
      .map((w) => {
        const subLinks =
          w.links && w.links.length
            ? `<br>${w.links
                .map(
                  (l) =>
                    `<a href="${l.url}" target="_blank" rel="noopener noreferrer">${l.label}</a>`
                )
                .join(' | ')}`
            : '';

        return `
          <div class="workshop-item">
            <a href="${w.url}" target="_blank" rel="noopener noreferrer">
              <img src="${w.image}" alt="${w.alt}">
            </a>
            <a href="${w.url}" target="_blank" rel="noopener noreferrer" class="workshop-title">${w.title}</a>
            <p>${w.description}${subLinks}</p>
          </div>`;
      })
      .join('');

    return `
      <section class="workshops-section">
        <div class="workshops-container">${items}</div>
      </section>`;
  }

  function renderContact() {
    const items = content.contact
      .map((c) => {
        const extAttrs = c.external
          ? 'target="_blank" rel="noopener noreferrer"'
          : '';
        return `
          <a href="${c.url}" ${extAttrs}>
            <img src="${c.icon}" alt="${c.alt}" class="contact-icon"/>${c.label}
          </a>`;
      })
      .join('');

    return `
      <section class="contact-section">
        <div class="contact-info">${items}</div>
      </section>`;
  }

  const renderers = {
    home: renderAbout,
    about: renderAbout,
    research: renderResearch,
    workingpapers: renderResearch,
    inprogress: renderResearch,
    media: renderMedia,
    press: renderMedia,
    workshops: renderWorkshops,
    contact: renderContact,
  };

  function normalizePage(pageName) {
    if (!pageName || pageName === 'home') return 'about';
    if (pageName === 'workingpapers' || pageName === 'inprogress') {
      return 'research';
    }
    if (pageName === 'press') return 'media';
    return renderers[pageName] ? pageName : 'about';
  }

  function setActiveNav(canonicalPage) {
    navLinks.forEach((link) => {
      const target = (link.getAttribute('href') || '').replace('#', '');
      link.classList.toggle('active-link', target === canonicalPage);
    });
  }

  function updateContent(rawPageName, pushToHistory = false, immediate = false) {
    const pageName = normalizePage(rawPageName);
    const render = renderers[pageName];
    setActiveNav(pageName);

    if (immediate) {
      pageContent.innerHTML = render();
      window.scrollTo(0, 0);
      requestAnimationFrame(() => {
        pageContent.style.opacity = 1;
      });
      return;
    }

    pageContent.style.opacity = 0;
    setTimeout(() => {
      pageContent.innerHTML = render();
      window.scrollTo(0, 0);
      pageContent.style.opacity = 1;

      if (pushToHistory) {
        window.history.pushState({ page: pageName }, '', `#${pageName}`);
      }
    }, 200);
  }

  pageContent.addEventListener('click', (e) => {
    const tab = e.target.closest('.figure-tab');
    if (tab) {
      const gallery = tab.closest('.research-gallery');
      if (!gallery) return;
      const img = gallery.querySelector('.gallery-img');
      img.src = tab.dataset.src;
      img.alt = tab.dataset.alt;
      gallery.querySelectorAll('.figure-tab').forEach((btn) => {
        const isActive = btn === tab;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      return;
    }

    const clickedImg = e.target.closest('.research-gallery .gallery-img');
    if (clickedImg) {
      const gallery = clickedImg.closest('.research-gallery');
      const tabs = Array.from(gallery.querySelectorAll('.figure-tab'));
      if (!tabs.length) return;
      const currentIdx = tabs.findIndex((btn) =>
        btn.classList.contains('active')
      );
      const nextTab = tabs[(currentIdx + 1) % tabs.length];
      nextTab.click();
    }
  });

  document.querySelectorAll('nav a, .header-link').forEach((link) => {
    link.addEventListener('click', function (e) {
      if (e.target.closest('.hamburger-menu')) return;
      e.preventDefault();
      let pageName = this.getAttribute('href').replace('.html', '');
      if (pageName.includes('#')) {
        pageName = pageName.split('#')[1];
      }
      updateContent(pageName, true, false);
      this.blur();
    });
  });

  window.addEventListener('popstate', (event) => {
    if (event.state && event.state.page) {
      updateContent(event.state.page, false, false);
    } else if (window.location.hash) {
      updateContent(window.location.hash.replace('#', ''), false, false);
    } else {
      updateContent('about', false, false);
    }
  });

  const initialPage = window.location.hash
    ? window.location.hash.replace('#', '')
    : 'about';
  updateContent(initialPage, false, true);
});
