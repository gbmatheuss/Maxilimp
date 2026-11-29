/* Maxilimp Tapeçaria — comportamento da página */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktop = window.matchMedia('(min-width: 1024px)');
const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max);
if (!reduceMotion) document.documentElement.classList.add('motion');

/* ---------- Menu do celular ---------- */
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.navigation');
const setMenu = open => {
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  navigation.classList.toggle('open', open);
};
menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ---------- Ano no rodapé ---------- */
document.querySelector('#year').textContent = new Date().getFullYear();

/* ---------- Faixa de serviços: começa centralizada ---------- */
const serviceMarquee = document.querySelector('.service-marquee');
const marqueeGroup = serviceMarquee.querySelector('.service-marquee-group');
const centerServiceMarquee = () => {
  const offset = (serviceMarquee.clientWidth - marqueeGroup.getBoundingClientRect().width) / 2;
  serviceMarquee.style.setProperty('--marquee-offset', `${offset}px`);
};
centerServiceMarquee();

/* ---------- Comparação antes e depois ---------- */
document.querySelectorAll('.compare').forEach(comparison => {
  const comparisonRange = comparison.querySelector('.compare-range');
  comparisonRange.addEventListener('input', () => {
    comparison.style.setProperty('--split', `${comparisonRange.value}%`);
  });
});

const comparisonDialog = document.querySelector('.compare-dialog');
const comparisonOpenButton = document.querySelector('.compare-open');
const comparisonCloseButton = document.querySelector('.compare-close');
comparisonOpenButton.addEventListener('click', () => comparisonDialog.showModal());
comparisonCloseButton.addEventListener('click', () => comparisonDialog.close());
comparisonDialog.addEventListener('click', event => {
  if (event.target === comparisonDialog) comparisonDialog.close();
});
comparisonDialog.addEventListener('close', () => comparisonOpenButton.focus());

/* ---------- Galeria de avaliações ---------- */
const reviewGallery = document.querySelector('.review-gallery');
const galleryButtons = document.querySelectorAll('.gallery-button');
const updateGalleryButtons = () => {
  const maxScroll = reviewGallery.scrollWidth - reviewGallery.clientWidth - 2;
  galleryButtons.forEach(button => {
    const forward = button.dataset.direction === '1';
    button.disabled = forward ? reviewGallery.scrollLeft >= maxScroll : reviewGallery.scrollLeft <= 2;
  });
};
galleryButtons.forEach(button => button.addEventListener('click', () => {
  const card = reviewGallery.querySelector('.review-shot');
  const step = card ? card.getBoundingClientRect().width + 10 : reviewGallery.clientWidth * .8;
  reviewGallery.scrollBy({ left: step * Number(button.dataset.direction) });
}));
reviewGallery.addEventListener('scroll', updateGalleryButtons, { passive: true });
updateGalleryButtons();

/* ---------- Menu: destaca a seção visível ---------- */
if ('IntersectionObserver' in window) {
  const navLinks = [...navigation.querySelectorAll('a[href^="#"]')];
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => {
        if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach(section => sectionObserver.observe(section));
}

/* ---------- Entradas ao rolar ---------- */
const revealItems = document.querySelectorAll('[data-reveal]');
if (!reduceMotion && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    });
  }, { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  revealItems.forEach(item => revealObserver.observe(item));
} else {
  revealItems.forEach(item => item.classList.add('is-in'));
}

/* ---------- Frase que acende palavra por palavra ---------- */
const statement = document.querySelector('[data-words]');
const wrapWords = node => {
  [...node.childNodes].forEach(child => {
    if (child.nodeType === Node.TEXT_NODE) {
      const fragment = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { fragment.append(part); return; }
        const word = document.createElement('span');
        word.className = 'word';
        word.textContent = part;
        fragment.append(word);
      });
      child.replaceWith(fragment);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      wrapWords(child);
    }
  });
};
if (statement) wrapWords(statement);
const statementWords = statement ? [...statement.querySelectorAll('.word')] : [];

/* ---------- Movimento guiado pela rolagem ---------- */
const siteHeader = document.querySelector('.site-header');
const hero = document.querySelector('.hero');
const compareStage = document.querySelector('[data-expand]');
const processPin = document.querySelector('.process-pin');
const processSticky = document.querySelector('.process-sticky');
const processSteps = document.querySelector('.process-steps');
const parallaxItems = [...document.querySelectorAll('[data-parallax]:not([data-parallax="hero"])')];
const floatingButton = document.querySelector('.floating-whatsapp');
const marqueeAnimation = () => serviceMarquee.querySelector('.service-marquee-track').getAnimations()[0];

let lastScrollY = window.scrollY;
let marqueeRate = 1;
let processDistance = 0;
let ticking = false;

const layout = () => {
  centerServiceMarquee();
  updateGalleryButtons();
  // Altura da área presa = altura da tela + quanto as etapas precisam andar.
  if (desktop.matches && !reduceMotion) {
    processSteps.style.setProperty('--px', '0px');
    const available = processSticky.clientWidth - processSteps.offsetLeft;
    processDistance = Math.max(0, processSteps.scrollWidth - available + parseFloat(getComputedStyle(processSticky).paddingRight));
    processPin.style.height = `${window.innerHeight + processDistance}px`;
  } else {
    processDistance = 0;
    processPin.style.height = '';
    processSteps.style.removeProperty('--px');
  }
  // Recuo lateral da comparação equivale à margem da página.
  const gutter = parseFloat(getComputedStyle(document.querySelector('.wrap')).paddingLeft) || 24;
  compareStage.style.setProperty('--gutter-pct', `${(gutter / compareStage.clientWidth * 100).toFixed(3)}%`);
};

const update = () => {
  ticking = false;
  const y = window.scrollY;
  const viewport = window.innerHeight;
  const delta = y - lastScrollY;

  // Cabeçalho: sólido depois do hero, some ao descer e volta ao subir.
  const heroBottom = hero.offsetTop + hero.offsetHeight - 80;
  siteHeader.classList.toggle('is-solid', y > heroBottom);
  if (Math.abs(delta) > 4) siteHeader.classList.toggle('is-hidden', delta > 0 && y > heroBottom);
  floatingButton.classList.toggle('is-visible', y > viewport * .6);

  if (!reduceMotion) {
    // Hero: a foto aproxima e desce, o nome sobe e some.
    hero.style.setProperty('--hero-p', clamp(y / hero.offsetHeight).toFixed(4));

    // Antes e depois: a foto se abre até ocupar a largura toda.
    const stageRect = compareStage.getBoundingClientRect();
    const expand = clamp((stageRect.top - viewport * .08) / (viewport * .7));
    compareStage.style.setProperty('--e', expand.toFixed(4));

    // Frase: palavras acendem conforme a leitura avança.
    if (statementWords.length) {
      const rect = statement.getBoundingClientRect();
      const progress = clamp((viewport * .85 - rect.top) / (rect.height + viewport * .4));
      const lit = Math.round(progress * statementWords.length);
      statementWords.forEach((word, index) => word.classList.toggle('lit', index < lit));
    }

    // Como funciona: etapas deslizam para o lado enquanto a seção fica presa.
    if (processDistance > 0) {
      const pinRect = processPin.getBoundingClientRect();
      const progress = clamp(-pinRect.top / (pinRect.height - viewport));
      processSteps.style.setProperty('--px', `${(-progress * processDistance).toFixed(1)}px`);
      processSticky.style.setProperty('--pp', progress.toFixed(4));
    }

    // Paralaxe suave nas fotos marcadas.
    parallaxItems.forEach(item => {
      const rect = item.parentElement.getBoundingClientRect();
      const offset = (rect.top + rect.height / 2 - viewport / 2) * Number(item.dataset.parallax);
      item.style.setProperty('--py', `${offset.toFixed(1)}px`);
    });

    // Faixa de serviços acelera com a velocidade da rolagem e desacelera sozinha.
    const target = 1 + Math.min(Math.abs(delta) / 6, 7);
    marqueeRate += (target - marqueeRate) * .12;
    const animation = marqueeAnimation();
    if (animation) animation.playbackRate = marqueeRate;
    if (marqueeRate > 1.02) schedule();
  }

  lastScrollY = y;
};

const schedule = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(update);
};

window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', () => { layout(); schedule(); }, { passive: true });
desktop.addEventListener('change', () => { layout(); schedule(); });
window.addEventListener('load', () => { layout(); schedule(); });
layout();
update();
