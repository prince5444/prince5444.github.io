document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  document.querySelectorAll('.contact-method').forEach(card => {
    const link = card.querySelector('a');
    const label = link.querySelector('small').textContent.trim();
    const value = link.href.replace(/^(mailto:|tel:)/, '');
    const button = document.createElement('button');
    const status = document.createElement('span');
    status.className = 'visually-hidden';
    status.setAttribute('role', 'status');
    button.type = 'button';
    button.className = 'clay-control';
    button.title = 'Copy ' + label;
    button.setAttribute('aria-label', button.title);
    button.innerHTML = '<i class="bi bi-copy" aria-hidden="true"></i>';
    card.append(button, status);
    let timer;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(value);
        button.classList.add('copied');
        button.firstChild.className = 'bi bi-check-lg';
        status.className = 'visually-hidden';
        status.textContent = label + ' copied';
        timer = setTimeout(() => {
          button.classList.remove('copied');
          button.firstChild.className = 'bi bi-copy';
          status.textContent = '';
        }, 1800);
      } catch {
        status.className = 'copy-error';
        status.textContent = value;
        window.getSelection().selectAllChildren(status);
      }
    });
  });
  const theme = document.querySelector('#theme');
  function syncTheme() {
    const dark = root.dataset.bsTheme === 'dark';
    theme.setAttribute('aria-pressed', String(dark));
    theme.firstElementChild.className = dark ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
  }
  syncTheme();
  theme.addEventListener('click', () => {
    root.dataset.bsTheme = root.dataset.bsTheme === 'dark' ? 'light' : 'dark';
    syncTheme();
    try { localStorage.setItem('portfolio-theme', root.dataset.bsTheme); } catch {}
  });

  const resume = document.querySelector('#resume');
  document.querySelector('.btn-resume').addEventListener('click', event => {
    if (!resume.showModal || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    resume.querySelector('iframe').src = event.currentTarget.href;
    resume.showModal();
  });
  resume.querySelector('button').addEventListener('click', () => resume.close());
  resume.addEventListener('click', event => {
    if (event.target === resume) resume.close();
  });

  const portrait = document.querySelector('.portrait');
  const tilt = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  function resetTilt() {
    portrait.style.removeProperty('--x');
    portrait.style.removeProperty('--y');
  }
  portrait.addEventListener('pointermove', event => {
    if (!tilt.matches || event.pointerType === 'touch') return;
    const box = portrait.getBoundingClientRect();
    portrait.style.setProperty('--x', (event.clientX - box.left) / box.width - .5);
    portrait.style.setProperty('--y', (event.clientY - box.top) / box.height - .5);
  });
  portrait.addEventListener('pointerleave', resetTilt);
  tilt.addEventListener('change', resetTilt);

  const skills = document.querySelector('#skills');
  skills.querySelectorAll('.skill-group-card').forEach(group => {
    const note = document.createElement('p');
    note.className = 'skill-note';
    note.setAttribute('role', 'status');
    group.append(note);
  });
  skills.addEventListener('click', event => {
    const item = event.target.closest('.tech-item');
    if (!item) return;
    const selected = skills.querySelector('.tech-item[aria-pressed="true"]');
    if (selected) {
      selected.setAttribute('aria-pressed', 'false');
      selected.closest('.skill-group-card').querySelector('.skill-note').textContent = '';
      if (selected === item) return;
    }
    item.setAttribute('aria-pressed', 'true');
    item.closest('.skill-group-card').querySelector('.skill-note').textContent = item.dataset.note;
  });
  const name = document.querySelector('.intro h1');
  const words = name.textContent.trim().split(/\s+/);
  name.setAttribute('aria-label', words.join(' '));
  name.replaceChildren();
  let position = 0;
  words.forEach((word, index) => {
    const line = document.createElement('span');
    line.setAttribute('aria-hidden', 'true');
    for (const character of word) {
      const letter = document.createElement('span');
      letter.textContent = character;
      letter.style.setProperty('--order', position++);
      line.append(letter);
    }
    if (index) name.append(' ');
    name.append(line);
  });

  // Animate on entry without hiding offscreen content from search or keyboard users.
  const reveal = new IntersectionObserver((entries, observer) => {
    let order = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (reducedMotion.matches || !entry.target.animate) continue;
      entry.target.animate([
        { opacity: 0.15, translate: '0 24px' },
        { opacity: 1, translate: '0 0' }
      ], {
        duration: 520,
        delay: Math.min(order++, 3) * 65,
        easing: 'cubic-bezier(.2,.8,.25,1)',
        fill: 'backwards'
      });
    }
  }, { threshold: 0.05 });
  document.querySelectorAll(
    '.section-heading, .section .row > div, .stat-card, #projects .mt-5, .footer'
  ).forEach(element => reveal.observe(element));

  const counters = document.querySelectorAll('.counter');
  const counterObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const counter = entry.target;
        const target = parseInt(counter.dataset.target, 10);
        const suffix = counter.dataset.suffix || '';
        const duration = reducedMotion.matches ? 1 : 900;
        const startTime = performance.now();

        const updateCounter = (currentTime) => {
          const progress = Math.min((currentTime - startTime) / duration, 1);
          const value = Math.floor(progress * target);
          counter.textContent = `${value}${suffix}`;

          if (progress < 1) {
            requestAnimationFrame(updateCounter);
          } else {
            counter.textContent = `${target}${suffix}`;
          }
        };

        requestAnimationFrame(updateCounter);
        observer.unobserve(counter);
      });
    },
    { threshold: 0.6 }
  );

  counters.forEach((counter) => counterObserver.observe(counter));

  const navLinks = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('main section[id]');
  const progress = document.querySelector('.scroll-progress');
  const timeline = document.querySelector('.timeline');
  const quick = document.querySelector('.quick-connect');
  const clamp = value => Math.max(0, Math.min(1, value));

  const setActiveLink = () => {
    const distance = Math.max(1, root.scrollHeight - innerHeight);
    const bounds = timeline.getBoundingClientRect();
    progress.style.transform = 'scaleX(' + clamp(scrollY / distance) + ')';
    timeline.style.setProperty('--travel', clamp((innerHeight * .72 - bounds.top) / bounds.height));
    quick.hidden = scrollY >= distance - 100 && !document.querySelector('#connect:popover-open');
    let currentId = 'home';
    sections.forEach((section) => {
      const sectionTop = section.offsetTop - 120;
      if (window.scrollY >= sectionTop) {
        currentId = section.getAttribute('id');
      }
    });

    if (scrollY >= distance - 2) currentId = 'contact';
    navLinks.forEach((link) => {
      const active = link.hash === '#' + currentId;
      if (link.classList.contains('active') === active) return;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };

  window.addEventListener('scroll', setActiveLink, { passive: true });
  window.addEventListener('resize', setActiveLink);
  new ResizeObserver(setActiveLink).observe(document.body);
  setActiveLink();

  const topics = document.querySelectorAll('.learning-card');
  const tracker = document.querySelector('.topic-progress');
  const meter = tracker.querySelector('progress');
  meter.max = topics.length;
  tracker.hidden = false;
  function updateTopics() {
    const count = document.querySelectorAll('.learning-card.explored').length;
    meter.value = count;
    tracker.querySelector('span').textContent = `${count} of ${topics.length} topics explored`;
  }
  topics.forEach(topic => topic.addEventListener('toggle', () => {
    if (topic.open) {
      topic.classList.add('explored');
      updateTopics();
    }
  }));
  updateTopics();

  const preview = document.querySelector('#preview');
  const cards = [...document.querySelectorAll('#projects .project-card, #demos .project-card')];
  let current = 0;

  function showProject(index) {
    current = (index + cards.length) % cards.length;
    const card = cards[current];
    const image = card.querySelector('img').cloneNode();
    if (image.dataset.preview) {
      image.src = image.dataset.preview;
      image.alt = card.querySelector('h3').textContent.trim() + ' website preview';
    }
    image.loading = 'eager';
    const details = card.querySelector('.project-body').cloneNode(true);
    const caseStudy = details.querySelector('details');
    if (caseStudy) caseStudy.open = true;
    const title = details.querySelector('h3');
    title.id = 'preview-title';
    preview.querySelector('.preview-content').replaceChildren(image, details);
    preview.querySelector('.preview-bar span').textContent =
      `${current + 1} / ${cards.length} · ${title.textContent.trim()}`;
    preview.scrollTop = 0;
    document.dispatchEvent(new CustomEvent('project-preview', {
      detail: cards[current].querySelector('h3').textContent.trim()
    }));
  }

  cards.forEach((card, index) => {
    const image = card.querySelector('img');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'preview-trigger';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', 'Preview ' + card.querySelector('h3').textContent.trim());
    image.replaceWith(button);
    button.append(image);
    button.addEventListener('click', () => {
      showProject(index);
      preview.showModal();
    });
  });
  preview.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => showProject(current + Number(button.dataset.step)));
  });
  preview.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showProject(current - 1);
    if (event.key === 'ArrowRight') showProject(current + 1);
  });
  preview.querySelector('.preview-close').addEventListener('click', () => preview.close());
  preview.addEventListener('click', event => {
    if (event.target === preview) preview.close();
  });

  const menu = document.getElementById('navbarNav');
  navLinks.forEach(link => link.addEventListener('click', () => {
    if (menu.classList.contains('show')) {
      bootstrap.Collapse.getOrCreateInstance(menu, { toggle: false }).hide();
    }
  }));
});
