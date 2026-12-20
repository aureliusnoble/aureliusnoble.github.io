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

  function renderWorkingPapers() {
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
            <div class="research-img">
              <img src="${paper.image}" alt="${paper.title}">
            </div>
            <div class="research-content">
              <h3><a ${titleLinkAttrs} class="paper-link">${paper.title}</a></h3>
              ${authorsHtml}
              <p>${paper.abstract}</p>
              ${paperBtnHtml}
            </div>
          </div>`;
      })
      .join('<hr>');

    return `<section class="research-section">${items}</section>`;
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
    about: renderAbout,
    workingpapers: renderWorkingPapers,
    inprogress: renderWorkingPapers,
    workshops: renderWorkshops,
    contact: renderContact,
  };

  function updateContent(pageName, pushToHistory = false) {
    if (pageName === 'home') {
      pageContent.style.opacity = 0;
      setTimeout(() => {
        pageContent.innerHTML = '';
      }, 500);

      if (pushToHistory) {
        window.history.pushState({ page: 'home' }, '', '#home');
      }
      return;
    }

    const render = renderers[pageName];
    if (!render) return;

    pageContent.style.opacity = 0;
    setTimeout(() => {
      pageContent.innerHTML = render();
      pageContent.style.opacity = 1;

      if (pushToHistory) {
        window.history.pushState({ page: pageName }, '', `#${pageName}`);
      }
    }, 500);
  }

  document.querySelectorAll('nav a, .header-link').forEach((link) => {
    link.addEventListener('click', function (e) {
      if (e.target.closest('.hamburger-menu')) return;
      e.preventDefault();
      let pageName = this.getAttribute('href').replace('.html', '');
      if (pageName.includes('#')) {
        pageName = pageName.split('#')[1];
      }
      updateContent(pageName, true);
      this.blur();
    });
  });

  window.addEventListener('popstate', (event) => {
    if (event.state && event.state.page) {
      updateContent(event.state.page);
    } else if (window.location.hash) {
      updateContent(window.location.hash.replace('#', ''));
    } else {
      updateContent('home');
    }
  });

  if (window.location.hash) {
    updateContent(window.location.hash.replace('#', ''));
  } else {
    updateContent('home');
  }
});
