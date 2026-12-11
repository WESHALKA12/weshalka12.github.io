const $ = (s, root = document) => root.querySelector(s);
const esc = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[char]));
const asset = (file = '') => /^(\/|https?:)/.test(file) ? file : `/assets/images/${file}`;
const isVideo = (file = '') => /\.(mp4|webm|mov)$/i.test(file);
const colorValue = {
  black: '#222222',
  purple: '#8045a3',
  yellow: '#f2cc38',
  burgundy: '#6d2437',
  bordeaux: '#6d2437',
  brown: '#55392c',
  chocolate: '#55392c',
  chokolate: '#55392c',
  graphite: '#4c4b4b',
  grey: '#727474',
  coal: '#333333',
  ugol: '#333333',
  nude: '#c6ad98',
  beige: '#cbbba9',
  beage: '#cbbba9',
  cream: '#e6d8c9',
  milk: '#e6ddd2',
  ivory: '#f4ede4',
  white: '#f0ede6',
  pearlwhite: '#f0ede6',
  camel: '#b08d6c',
  mokko: '#7a5a4a',
  powdermocha: '#8b6c5c'
};
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let products = [];
let site = {contacts:{}, home:{}, sale:{items:[]}, reviews:{items:[]}};
const C = () => site.contacts || {};
const H = (key, fallback = '') => (site.home && site.home[key]) || fallback;
const waLink = () => `https://wa.me/${(C().whatsappPhone || '79818510666').replace(/\D/g, '')}`;
const isAvailable = (color) => color?.available !== false;
function maxPhone() {
  return C().maxPhone || C().phoneDisplay || '';
}
function maxButton(className = 'contact-cta contact-cta--max', label = 'Написать в MAX') {
  return `<button class="${className}" type="button" data-max-copy="${esc(maxPhone())}"><span>${esc(label)}</span><b>${esc(maxPhone())}</b></button>`;
}

let cart = [];
function loadCart() { try { cart = JSON.parse(localStorage.getItem('weshalka_cart') || '[]'); } catch { cart = []; } }
function saveCart() { try { localStorage.setItem('weshalka_cart', JSON.stringify(cart)); } catch {} updateCartBadge(); }
function addToCart(productId, colorId, size) {
  loadCart();
  const existing = cart.find((item) => item.productId === productId && item.colorId === colorId && item.size === size);
  if (existing) existing.qty += 1; else cart.push({productId, colorId, size, qty: 1});
  saveCart();
}
function removeFromCart(index) { loadCart(); cart.splice(index, 1); saveCart(); }
function updateCartBadge() {
  const badge = $('[data-cart-count]');
  if (!badge) return;
  const total = cart.reduce((sum, item) => sum + item.qty, 0);
  badge.textContent = total || '';
  badge.style.display = total ? 'flex' : 'none';
}
function formatPrice(num) { return num.toLocaleString('ru-RU') + ' ₽'; }

function coverFile(color) {
  if (!color) return '';
  return (color.files && color.files.length) ? color.files[0] : (color.video || '');
}

function productPath(product, color) {
  const path = `/product.html?id=${encodeURIComponent(product.id)}`;
  return color?.id ? `${path}&color=${encodeURIComponent(color.id)}` : path;
}

function productUrl(product, color) {
  const origin = (location.hostname && !location.hostname.includes('localhost') && !location.hostname.includes('127.0.0.1'))
    ? location.origin
    : 'https://theweshalka.ru';
  return new URL(productPath(product, color), origin).href;
}

function telegramDraft(message) {
  const base = C().telegramOrder || 'https://t.me/sharp_fin';
  const url = new URL(base);
  url.searchParams.set('text', message);
  return url.href;
}

function productInquiryMessage(product, color) {
  const name = color?.name || product.name || 'Модель';
  const parts = [];
  if (color?.label) parts.push(`Цвет: ${color.label}`);
  const length = color?.length || product.length;
  if (length) parts.push(`Длина: ${length}${/^\d+$/.test(String(length).trim()) ? ' см' : ''}`);
  const price = color?.price || product.price;
  if (price) parts.push(`Цена: ${price}`);
  const details = parts.join(' | ');
  const url = productUrl(product, color);

  return `Здравствуйте! Подскажите, пожалуйста, наличие модели «${name}»${details ? ` (${details})` : ''}.\n${url}`;
}

function telegramLink(product, color) {
  return telegramDraft(productInquiryMessage(product, color));
}

function productMedia(file, alt = '', loading = 'lazy', className = '') {
  if (!file) {
    return `<div class="media-placeholder ${className}" aria-hidden="true"><span>THE | WESHALKA</span></div>`;
  }
  return media(file, alt, loading, className);
}

function openCartDrawer() {
  loadCart();
  let existing = $('[data-cart-drawer]');
  if (existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.className = 'cart-overlay';
  overlay.setAttribute('data-cart-drawer', '');
  const lines = cart.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    const color = product?.colors.find((c) => c.id === item.colorId);
    const price = parseInt((color?.price || product?.price || '').replace(/\D/g, ''), 10) || 0;
    return {item, product, color, price};
  });
  const items = lines.map(({item, product, color, price}, i) => {
    const remove = `<button class="cart-item__remove" type="button" data-remove-cart="${i}" aria-label="Удалить">&times;</button>`;
    if (!color || !isAvailable(color)) {
      return `<div class="cart-item"><div class="cart-item__info"><strong>${esc(product?.name || 'Товар')}</strong><span>Этот вариант больше не доступен. Удалите его и выберите другой.</span></div>${remove}</div>`;
    }
    return `<div class="cart-item"><div class="cart-item__img">${productMedia(coverFile(color), product.name)}</div><div class="cart-item__info"><strong>${esc(color.name || product.name)}</strong><span>${esc(color.label)}, ${esc(item.size)} · ${item.qty} шт.</span><span class="cart-item__price">${price ? formatPrice(price * item.qty) : 'Цена не указана'}</span></div>${remove}</div>`;
  }).join('');
  const canOrder = lines.length > 0 && lines.every(({color}) => color && isAvailable(color));
  const total = lines.reduce((sum, {price, item}) => sum + price * item.qty, 0);
  const telegramText = lines.map(({item, product, color}, idx) => {
    if (!color) return '';
    const length = color?.length || product?.length;
    const lengthStr = length ? ` | Длина: ${length}${/^\d+$/.test(String(length).trim()) ? ' см' : ''}` : '';
    const price = color?.price || product?.price || '';
    const priceStr = price ? ` — ${price}` : '';
    return `${idx + 1}. «${color?.name || product.name}»\nЦвет: ${color?.label || '?'}, Размер: ${item.size}${lengthStr}, ${item.qty} шт.${priceStr}\n${productUrl(product, color)}`;
  }).filter(Boolean).join('\n\n');
  const cartOrderMessage = `Здравствуйте! Хочу оформить заказ:\n\n${telegramText}\n\nИтого: ${formatPrice(total)}`;
  overlay.innerHTML = `<div class="cart-drawer"><div class="cart-drawer__head"><h3>Корзина</h3><button class="cart-drawer__close" type="button" data-close-cart aria-label="Закрыть">&times;</button></div><div class="cart-drawer__body">${cart.length ? items : '<p class="cart-empty">Корзина пуста</p>'}</div>${canOrder ? `<div class="cart-drawer__footer"><div class="cart-total"><span>Итого:</span><strong>${formatPrice(total)}</strong></div><a class="button button--dark cart-order-btn" href="${esc(telegramDraft(cartOrderMessage))}" target="_blank" rel="noopener noreferrer">Оформить заказ в Telegram <span>↗</span></a>${maxButton('button button--outline cart-order-btn cart-order-btn--max', 'Оформить заказ в MAX')}<p class="cart-note">${esc(C().paymentNote || 'Оплата при получении или через Яндекс Сплит без переплаты')}.</p></div>` : ''}</div>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('is-open'));
  overlay.addEventListener('click', (event) => { if (event.target === overlay || event.target.closest('[data-close-cart]')) { overlay.classList.remove('is-open'); setTimeout(() => overlay.remove(), 300); } });
  bindMaxCopy(overlay, cartOrderMessage);
  overlay.querySelectorAll('[data-remove-cart]').forEach((btn) => btn.addEventListener('click', () => { removeFromCart(Number(btn.dataset.removeCart)); openCartDrawer(); }));
}
const GROUPS = [
  {id:'classic', label:'Классика'},
  {id:'fitted', label:'Приталенные модели'},
  {id:'robe', label:'Пальто-халаты'},
  {id:'stand', label:'Пальто со стойкой'},
  {id:'blazer', label:'Пальто-пиджаки'},
  {id:'tall', label:'Высокий рост 170+'},
  {id:'winter', label:'Зимние пальто'},
  {id:'fur', label:'Экошубы'},
  {id:'trench', label:'Тренчи'}
];
const posters = {};
function collectPosters() {
  products.forEach((product) => (product.colors || []).forEach((color) => {
    const photo = (color.files || []).find((file) => !isVideo(file));
    [...(color.files || []), color.video].forEach((file) => { if (file && isVideo(file) && photo && !posters[file]) posters[file] = photo; });
  }));
}
function productGroups(product) { return product.groups || []; }

function header() {
  return `<a class="skip-link" href="#main">К содержанию</a><header class="site-header" data-header><a class="brand" href="/" aria-label="THE | WESHALKA — на главную">THE <span>|</span> WESHALKA</a><nav class="desktop-nav" aria-label="Основная навигация"><a href="/catalog.html">Каталог</a><a href="/catalog.html?type=coats">Пальто</a><a href="/catalog.html?group=fur">Экошубы</a><a href="/catalog.html?type=trench">Тренчи</a><a href="/sale.html">Акции</a><a href="/collection.html">Коллекции</a><a href="/about.html">О нас</a><a href="/contacts.html">Контакты</a></nav><div class="header-actions"><button class="cart-toggle" type="button" data-cart-toggle aria-label="Корзина"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg><span class="cart-badge" data-cart-count style="display:none"></span></button><a class="header-link" href="${esc(C().telegramChannel || 'https://t.me/The_weshalka')}" target="_blank" rel="noopener noreferrer">Telegram <span>↗</span></a></div><button class="menu-toggle" type="button" aria-label="Меню" aria-expanded="false" aria-controls="mobile-menu" data-menu-toggle><span></span><span></span><span></span></button></header><div class="mobile-menu" id="mobile-menu" data-mobile-menu aria-hidden="true"><nav aria-label="Мобильная навигация"><a href="/catalog.html">Каталог <small>01</small></a><a href="/catalog.html?type=coats">Пальто <small>02</small></a><a href="/catalog.html?group=fur">Экошубы <small>03</small></a><a href="/catalog.html?type=trench">Тренчи <small>04</small></a><a href="/sale.html">Акции <small>05</small></a><a href="/collection.html">Коллекции <small>06</small></a><a href="/about.html">О нас <small>07</small></a><a href="/contacts.html">Контакты <small>08</small></a></nav><a href="${esc(C().telegramChannel || 'https://t.me/The_weshalka')}" target="_blank" rel="noopener noreferrer" class="menu-contact">Перейти в Telegram <span>↗</span></a></div>`;
}

function footer() {
  return `<footer class="site-footer"><div class="footer-main"><a class="brand" href="/">THE <span>|</span> WESHALKA</a><div class="footer-info"><p>Верхняя одежда<br>для выразительного образа.</p><p class="footer-address">📍 ${esc(C().address || 'Санкт-Петербург, ул. Садовая, 26Б')}<br>🕒 ${esc(C().hours || 'Ежедневно с 12:00 до 20:00')}</p></div><div class="footer-socials"><a href="${esc(C().telegramChannel || 'https://t.me/The_weshalka')}" target="_blank" rel="noopener noreferrer" class="footer-link">Telegram ↗</a><button class="footer-link footer-link--button" type="button" data-max-copy="${esc(maxPhone())}">MAX: ${esc(maxPhone())}</button><a href="${esc(C().vk || 'https://vk.ru/club161262776')}" target="_blank" rel="noopener noreferrer" class="footer-link">ВКонтакте ↗</a><a href="${waLink()}" target="_blank" rel="noopener noreferrer" class="footer-link">WhatsApp ↗</a></div></div><div class="footer-bottom"><span>© ИП Гриднева Гулафруз. THE | WESHALKA. Все права защищены.</span><div><a href="/privacy.html">Политика конфиденциальности</a><a href="/personal-data.html">Персональные данные</a><a href="/documents.html">Документы</a></div><a href="https://vertostudio.ru" target="_blank" rel="noopener noreferrer" class="footer-credit">Website by Verto Studio</a></div></footer>`;
}

function media(file, alt, loading = 'lazy', className = '') {
  if (!file) return '';
  if (isVideo(file)) {
    const poster = posters[file];
    return `<video class="${className}" src="${asset(file)}"${poster ? ` poster="${asset(poster)}" data-fallback="${esc(poster)}"` : ''} aria-label="${esc(alt)}" muted loop autoplay playsinline preload="metadata"></video>`;
  }
  const priority = loading === 'eager' ? ' fetchpriority="high"' : '';
  return `<img class="${className}" src="${asset(file)}" alt="${esc(alt)}" loading="${loading}" decoding="async"${priority} width="1280" height="1707">`;
}

function firstColor(product) { return product.colors?.[0] || {}; }
function firstFile(product) { return firstColor(product).files?.[0]; }
function productLabel(product) { return `${product.name} — ${product.title}`; }
function modelWord(count) { const n = count % 100, d = count % 10; if (n > 10 && n < 20) return 'моделей'; return d === 1 ? 'модель' : d > 1 && d < 5 ? 'модели' : 'моделей'; }
function heroFrames() {
  const frames = [];
  const seen = new Set();
  products.forEach((product) => {
    if (frames.length >= 12) return;
    const color = (product.colors || [])[0];
    if (!color) return;
    const file = color.files?.[0] || color.video;
    if (!file || seen.has(file)) return;
    seen.add(file);
    frames.push({file, title: color.name || product.name, collection: product.collection || 'THE | WESHALKA', label: color.label || '', alt: `${color.name || product.name}, ${color.label || ''}`, productId: product.id, video: isVideo(file)});
  });
  return frames;
}
function bindHeroShowcase() {
  const root = $('[data-hero-showcase]');
  if (!root) return;
  const frame = $('[data-hero-frame]', root);
  const mediaRoot = $('[data-hero-media]', root);
  const title = $('[data-hero-title]', root);
  const collection = $('[data-hero-collection]', root);
  const label = $('[data-hero-label]', root);
  const counter = $('[data-hero-counter]', root);
  const dots = $('[data-hero-dots]', root);
  const frames = heroFrames();
  if (!frame || !mediaRoot || frames.length < 2) return;
  root.setAttribute('role', 'region');
  root.setAttribute('aria-roledescription', 'carousel');
  root.setAttribute('aria-label', 'Подборка моделей THE | WESHALKA. Нажмите справа или слева для переключения.');
  root.setAttribute('tabindex', '0');
  let index = 0;
  let timer;
  let pointerStartX = null;
  const render = (next, instant = false) => {
    index = (next + frames.length) % frames.length;
    const item = frames[index];
    const swap = () => {
      mediaRoot.innerHTML = media(item.file, item.alt, 'eager', 'hero-showcase__media');
      title.textContent = item.title;
      collection.textContent = `${item.collection}${item.video ? ' / VIDEO' : ''}`;
      label.textContent = item.label;
      if (counter) counter.textContent = '';
      dots?.querySelectorAll('button').forEach((button, dotIndex) => button.classList.toggle('is-active', dotIndex === index));
    };
    if (instant || reducedMotion) {
      swap();
      return;
    }
    frame.classList.add('is-changing');
    window.setTimeout(() => { swap(); frame.classList.remove('is-changing'); }, 320);
  };
  dots.innerHTML = frames.map((item, dotIndex) => `<button type="button" class="${dotIndex === 0 ? 'is-active' : ''}" data-hero-dot="${dotIndex}" aria-label="Показать ${esc(item.title)}"></button>`).join('');
  const reset = () => { window.clearInterval(timer); if (!reducedMotion) timer = window.setInterval(() => render(index + 1), 1900); };
  const advance = (direction = 1) => { render(index + direction); reset(); };
  dots.querySelectorAll('button').forEach((button) => button.addEventListener('click', (event) => { event.stopPropagation(); render(Number(button.dataset.heroDot)); reset(); }));
  root.addEventListener('pointerdown', (event) => { if (!event.target.closest('button, a')) pointerStartX = event.clientX; });
  root.addEventListener('pointerup', (event) => {
    if (pointerStartX === null || event.target.closest('button, a')) { pointerStartX = null; return; }
    const delta = event.clientX - pointerStartX;
    pointerStartX = null;
    if (Math.abs(delta) > 40) advance(delta < 0 ? 1 : -1);
    else advance(event.clientX >= root.getBoundingClientRect().left + root.getBoundingClientRect().width * .55 ? 1 : -1);
  });
  root.addEventListener('pointercancel', () => { pointerStartX = null; });
  root.addEventListener('keydown', (event) => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); advance(event.key === 'ArrowRight' ? 1 : -1); } });
  render(0, true);
  reset();
}
// A shade can be shared by different variants, each with its own photos and sizes.
function catalogColors(colors) {
  const used = new Set();
  return colors.filter((color) => (color.files || []).length || color.video).map((color) => {
    const base = color.id || `custom:${color.label}`;
    let key = base;
    if (used.has(key)) {
      const named = `${base}:${color.label}`;
      key = named;
      let n = 2;
      while (used.has(key)) key = `${named}:${n++}`;
    }
    used.add(key);
    const swatch = /^#[0-9a-f]{6}$/i.test(color.swatch || '')
      ? color.swatch
      : colorValue[color.id] || '#bbb';
    return {...color, id: key, swatch};
  });
}

function swatches(product, selected, compact = false) {
  const colors = product.colors;
  const caption = colors.find((color) => color.id === selected)?.label || '';
  const dots = colors.map((color) => {
    const style = `style="--swatch:${color.swatch}"`;
    if (colors.length === 1) return `<span class="swatch" ${style} aria-hidden="true"></span>`;
    const active = color.id === selected;
    return `<button class="swatch ${active ? 'is-active' : ''}" type="button" data-color="${esc(color.id)}" ${style} aria-label="${esc(color.label)}" aria-pressed="${active}"></button>`;
  }).join('');
  return `<div class="swatches ${compact ? 'swatches--compact' : ''}" role="group" aria-label="Цветовые варианты">${dots}<span class="color-caption">${esc(caption)}</span></div>`;
}

function updateSwatches(root, color) {
  root.querySelectorAll('[data-color]').forEach((button) => {
    const active = button.dataset.color === color.id;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  $('.color-caption', root).textContent = color.label;
}

function cardPrice(product, color) {
  const old = color.oldPrice || product.oldPrice;
  const current = color.price || product.price || 'Цена уточняйте';
  return `${old ? `<s class="old-price">${esc(old)}</s> ` : ''}${esc(current)}`;
}

function setCardColor(card, id) {
  const product = products.find((item) => item.id === card.dataset.id);
  const color = product?.colors.find((item) => item.id === id);
  if (!color) return;
  const visual = $('.catalog-card__visual', card);
  const mediaElement = $('img, video, .media-placeholder', visual);
  mediaElement.outerHTML = productMedia(coverFile(color), `${product.name}, ${color.label}`, 'eager');
  const path = productPath(product, color);
  visual.href = path;
  visual.setAttribute('aria-label', `Открыть ${color.name || product.name}, ${color.label}`);
  $('.card-price a', card).href = path;
  $('[data-card-stock]', card).hidden = isAvailable(color);
  $('h2', card).textContent = color.name || product.name;
  $('.catalog-card__info p', card).textContent = color.title || product.title || '';
  $('.card-price strong', card).innerHTML = cardPrice(product, color);
  card.dataset.price = (color.price || product.price || '').replace(/\D/g, '');
  updateSwatches(card, color);
  const priceFilter = $('[data-filter="price"]');
  if (priceFilter && priceFilter.value !== 'all') applyCatalogFilters();
}

function productCard(product, index = 0) {
  const color = firstColor(product);
  const file = coverFile(color);
  const alt = `${product.name}, ${color.label || ''}`;
  const out = !(product.colors || []).some(isAvailable);
  return `<article class="catalog-card${out ? ' is-out' : ''}" data-card data-id="${esc(product.id)}" data-category="${esc(product.category)}" data-silhouette="${esc(product.silhouette)}" data-collection="${esc(product.collection)}" data-tall="${product.tall ? 'yes' : 'no'}" data-group="${esc(productGroups(product).join(' '))}" data-season="${product.winter ? 'winter' : 'demi'}" data-price="${parseInt((color.price || product.price || '').replace(/\D/g,''),10) || ''}"><a class="catalog-card__visual" href="/product.html?id=${encodeURIComponent(product.id)}" aria-label="Открыть ${esc(product.name)}">${product.badge ? `<span class="badge">${esc(product.badge)}</span>` : ''}${productMedia(file, alt, index < 2 ? 'eager' : 'lazy')}</a><div class="catalog-card__info"><div><small>${esc(product.collection)}${product.tall ? ' / 170+' : ''}</small><h2>${esc(color.name || product.name)}</h2><p>${esc(color.title || product.title)}</p>${swatches(product, color.id, true)}<p data-card-stock class="availability availability--out" ${isAvailable(color) ? 'hidden' : ''}>Нет в наличии</p></div><div class="card-price"><strong>${cardPrice(product, color)}</strong><a class="underlink" href="/product.html?id=${encodeURIComponent(product.id)}">Открыть <span>↗</span></a></div></div></article>`;
}

function shell(content, title = '') {
  const app = $('#app');
  app.innerHTML = `${header()}<main id="main">${content}</main>${footer()}`;
  if (title) document.title = `${title} — THE | WESHALKA`;
  bindCommon();
  if (!$('[data-product-detail]')) bindMaxCopy(document);
  bindHeroShowcase();
  bindProductGallery();
}

function bindVideoFallback() {
  document.addEventListener('error', (event) => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || !video.dataset.fallback) return;
    const img = document.createElement('img');
    img.className = video.className;
    img.src = asset(video.dataset.fallback);
    img.alt = video.getAttribute('aria-label') || '';
    img.decoding = 'async';
    video.replaceWith(img);
  }, true);
}

function groupLinks(dark = false) {
  return `<nav class="group-links ${dark ? 'group-links--dark' : ''}" aria-label="Категории каталога">${GROUPS.filter((group) => products.some((product) => productGroups(product).includes(group.id))).map((group, i) => {
    const count = products.filter((product) => productGroups(product).includes(group.id)).length;
    return `<a href="/catalog.html?group=${group.id}"><small>${String(i + 1).padStart(2, '0')}</small><span>${esc(group.label)}</span><i>${count} ${modelWord(count)}</i></a>`;
  }).join('')}</nav>`;
}

function bindCommon() {
  const headerEl = $('[data-header]');
  const syncHeader = () => headerEl?.classList.toggle('is-scrolled', window.scrollY > 30);
  window.addEventListener('scroll', syncHeader, {passive:true}); syncHeader();
  const toggle = $('[data-menu-toggle]'); const menu = $('[data-mobile-menu]');
  const setMenu = (open) => { toggle?.setAttribute('aria-expanded', String(open)); menu?.setAttribute('aria-hidden', String(!open)); menu?.classList.toggle('is-open', open); document.body.classList.toggle('is-locked', open); };
  toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } }), {threshold:.1}) : null;
  document.querySelectorAll('.reveal').forEach((item) => observer ? observer.observe(item) : item.classList.add('is-visible'));
  document.querySelectorAll('[data-color]').forEach((button) => button.addEventListener('click', () => {
    if ($('[data-product-detail]')) setProductColor(button.dataset.color);
    else {
      const card = button.closest('[data-card]');
      if (card) setCardColor(card, button.dataset.color);
    }
  }));
  const cartToggle = $('[data-cart-toggle]');
  if (cartToggle) cartToggle.addEventListener('click', openCartDrawer);
  const addToCartBtn = $('[data-add-to-cart]');
  let addFeedbackTimer;
  if (addToCartBtn) addToCartBtn.addEventListener('click', () => {
    const sizeSelect = $('[data-size]');
    const size = sizeSelect?.value;
    if (!size) { sizeSelect?.focus(); sizeSelect?.classList.add('shake'); setTimeout(() => sizeSelect?.classList.remove('shake'), 600); return; }
    if (!isAvailable(activeProduct.colors.find((color) => color.id === activeColor))) return;
    addToCart(activeProduct.id, activeColor, size);
    addToCartBtn.textContent = '✓ Добавлено';
    addToCartBtn.disabled = true;
    clearTimeout(addFeedbackTimer);
    addFeedbackTimer = setTimeout(() => {
      addToCartBtn.textContent = 'Добавить в корзину';
      const selected = activeProduct.colors.find((color) => color.id === activeColor);
      addToCartBtn.disabled = !canAddToCart(selected);
      if (!colorSizes(selected).length) addToCartBtn.textContent = 'Уточните размер';
    }, 1500);
  });
  loadCart();
  updateCartBadge();
}

function editorialLink() {
  const product = products.find((p) => p.id === H('editorialProduct')) || products[0];
  if (!product) return '';
  const image = H('editorialImage') || firstFile(product);
  return `<a class="editorial-image-link" href="/product.html?id=${encodeURIComponent(product.id)}" aria-label="Открыть ${esc(product.name)}">${media(image, `${product.name} — ${product.title}`)}<span class="editorial-image-link__hint">Открыть ${esc(product.name)} ↗</span></a>`;
}
function homePage() {
  const heroProduct = products[0];
  if (!heroProduct) {
    shell('<section class="page-hero"><h1>Каталог обновляется</h1><a class="button button--dark" href="/contacts.html">Связаться с шоурумом</a></section>');
    return;
  }
  const heroColor = firstColor(heroProduct);
  const selected = (site.home?.featured || []).map((id) => products.find((p) => p.id === id)).filter(Boolean);
  const tallProducts = products.filter((p) => p.tall === true);
  const regularProducts = products.filter((p) => !p.tall && !productGroups(p).includes('fur'));
  const standProducts = products.filter((p) => productGroups(p).includes('stand'));
  const furProducts = products.filter((p) => productGroups(p).includes('fur'));
  const standSection = standProducts.length ? `<section class="stand-feature"><div class="stand-feature__copy reveal"><p class="eyebrow">${esc(H('standEyebrow'))}</p><h2>${esc(H('standTitle'))}<br><em>${esc(H('standTitleAccent'))}</em></h2><p>${esc(H('standText'))}</p><a class="button button--dark" href="/catalog.html?group=stand">Смотреть коллекцию <span>↗</span></a></div><div class="stand-feature__media reveal">${media(H('standVideo', 'catalog/demi-season/stand-collar/oversize-icon/black/oversize-icon-black-video.mp4'), 'Видео серии пальто со стойкой')}</div></section><section class="section catalog-preview stand-models"><div class="section-head"><div><p class="eyebrow">Пальто со стойкой / ${String(standProducts.length).padStart(2, '0')}</p><h2>Модели<br><em>серии</em></h2></div><a class="underlink" href="/catalog.html?group=stand">Вся серия <span>↗</span></a></div><div class="catalog-grid catalog-grid--three">${standProducts.map((p, i) => productCard(p, i)).join('')}</div></section>` : '';
  const furSection = furProducts.length ? `<section class="stand-feature section--dark"><div class="stand-feature__copy reveal"><p class="eyebrow">${esc(H('furEyebrow'))}</p><h2>${esc(H('furTitle'))}<br><em>${esc(H('furTitleAccent'))}</em></h2><p>${esc(H('furText'))}</p><a class="button button--light" href="/catalog.html?group=fur">Смотреть шубы <span>↗</span></a></div><div class="stand-feature__media reveal">${media(H('furImage', 'catalog/winter/fur-coats/fur-ostrich/black/fur-ostrich-black-01.jpg'), 'Экошубы — зимняя коллекция')}</div></section><section class="section catalog-preview"><div class="section-head"><div><p class="eyebrow">Экошубы / ${String(furProducts.length).padStart(2, '0')}</p><h2>Зимние<br><em>шубы</em></h2></div><a class="underlink" href="/catalog.html?group=fur">Все шубы <span>↗</span></a></div><div class="catalog-grid catalog-grid--three">${furProducts.slice(0,3).map((p, i) => productCard(p, i)).join('')}</div></section>` : '';
  const groupsSection = `<section class="section groups-section"><div class="section-head"><div><p class="eyebrow">Категории</p><h2>Каталог<br><em>по разделам</em></h2></div><a class="underlink" href="/catalog.html">Весь каталог <span>↗</span></a></div>${groupLinks()}</section>`;
  shell(`<section class="hero"><div class="hero-copy"><div class="micro-row"><span>THE | WESHALKA</span><span>КОЛЛЕКЦИЯ</span></div><div class="hero-heading"><p class="eyebrow">${esc(H('heroEyebrow'))}</p><h1>${esc(H('heroTitle'))}<br><em>${esc(H('heroTitleAccent'))}</em></h1><p class="hero-lede">${esc(H('heroText'))}</p></div><div class="hero-actions"><a class="button button--dark" href="/catalog.html">Смотреть каталог <span>↗</span></a><a class="underlink" href="#editorial">О бренде <span>↓</span></a></div></div><div class="hero-visual" data-hero-showcase><div class="hero-visual__frame" data-hero-frame><div data-hero-media>${media(coverFile(heroColor), `${heroColor.name || heroProduct.name}, ${heroColor.label}`, 'eager', 'hero-showcase__media')}</div></div><div class="hero-visual__top"><span data-hero-title>${esc(heroColor.name || heroProduct.name)}</span><span data-hero-collection>${esc(heroProduct.collection || 'Высокий рост 170+')}</span></div><div class="hero-visual__bottom"><span data-hero-label>${esc(heroColor.label)}</span><span><span data-hero-counter></span> <b>↓</b></span></div><div class="hero-showcase__controls" data-hero-dots aria-label="Показатели слайдшоу"></div></div></section><section class="manifesto section" id="editorial"><div class="section-mark">/ 01</div><div class="manifesto-copy reveal"><p class="eyebrow">О бренде</p><h2>Точная<br><em>форма.</em><br>Спокойный<br>характер.</h2><p>${esc(H('aboutText'))}</p><a class="underlink" href="/collection.html">Смотреть коллекции <span>↗</span></a></div></section><section class="tall-feature section--brown"><div class="tall-feature__media reveal">${media(H('tallVideo', '15271605198805.MP4'),'Видео серии для высокого роста 170+','lazy')}</div><div class="tall-feature__copy reveal"><p class="eyebrow">${esc(H('tallEyebrow'))}</p><h2>${esc(H('tallTitle'))}<br><em>${esc(H('tallTitleAccent'))}</em></h2><p>${esc(H('tallText'))}</p><a class="button button--light" href="/catalog.html?group=tall">Открыть коллекцию 170+ <span>↗</span></a></div></section><section class="section catalog-preview"><div class="section-head"><div><p class="eyebrow">Высокий рост 170+ / ${String(tallProducts.length).padStart(2,'0')}</p><h2>Модели<br><em>серии 170+</em></h2></div><a class="underlink" href="/catalog.html?group=tall">Вся серия <span>↗</span></a></div><div class="catalog-grid catalog-grid--three">${tallProducts.map((p, i) => productCard(p, i)).join('')}</div></section><section class="universal-feature section"><div class="universal-feature__copy reveal"><p class="eyebrow">Универсальная длина</p><h2>${esc(H('universalTitle'))}<br><em>${esc(H('universalTitleAccent'))}</em></h2><p>${esc(H('universalText'))}</p><a class="button button--dark" href="/catalog.html">Смотреть все модели <span>↗</span></a></div><div class="catalog-grid catalog-grid--three">${regularProducts.slice(0, 3).map((p, i) => productCard(p, i)).join('')}</div></section>${standSection}${furSection}${groupsSection}<section class="section catalog-preview"><div class="section-head"><div><p class="eyebrow">Избранные модели</p><h2>Силуэты<br><em>коллекции</em></h2></div><a class="underlink" href="/catalog.html">Весь каталог <span>↗</span></a></div><div class="catalog-grid">${selected.map((p, i) => productCard(p, i)).join('')}</div></section><section class="split-editorial"><div class="split-editorial__visual">${editorialLink()}</div><div class="split-editorial__copy"><p class="eyebrow">Классика / 03</p><h2>${esc(H('editorialTitle'))}<br><em>${esc(H('editorialTitleAccent'))}</em></h2><p>${esc(H('editorialText'))}</p><a class="underlink underlink--light" href="/collection.html">Изучить коллекции <span>↗</span></a></div></section>${(site.reviews?.items || []).length ? '' : '<!--'}<section class="reviews-preview section"><div class="section-mark">/ 04</div><div class="reviews-preview__copy"><p class="eyebrow">Отзывы</p><h2>Реальные<br><em>отзывы клиентов</em></h2><p>Покупатели делятся впечатлениями о моделях THE | WESHALKA.</p><a class="underlink" href="/reviews.html">Читать отзывы <span>↗</span></a></div></section>${(site.reviews?.items || []).length ? '' : '-->'}<section class="contact-band"><div class="contact-band__meta"><span>THE | WESHALKA / 05</span><span>CONTACT</span></div><h2>${esc(H('contactTitle'))}<br><em>${esc(H('contactTitleAccent'))}</em></h2><p>${esc(H('contactText'))}</p><div class="contact-band__buttons"><a class="contact-cta" href="${esc(C().telegramOrder || 'https://t.me/sharp_fin')}" target="_blank" rel="noopener noreferrer"><span>Telegram</span><b>↗</b></a>${maxButton('contact-cta contact-cta--max', 'MAX')}<a class="contact-cta contact-cta--wa" href="${waLink()}" target="_blank" rel="noopener noreferrer"><span>WhatsApp *</span><b>↗</b></a></div><p class="meta-disclaimer meta-disclaimer--light">* WhatsApp — продукт Meta Platforms Inc., признанной экстремистской организацией в РФ.</p></section>`, 'Верхняя одежда');
}

function catalogPage(collectionOnly = false) {
  const heading = collectionOnly ? 'Коллекции' : 'Каталог';
  const intro = collectionOnly ? 'Классика, приталенные модели, пальто-халаты, пальто со стойкой, пальто-пиджаки, высокий рост 170+ и зимние пальто.' : 'Демисезонные и зимние пальто THE | WESHALKA. Выберите раздел и изучите модели.';
  shell(`<section class="page-hero"><p class="eyebrow">THE | WESHALKA / ${collectionOnly ? '01' : '02'}</p><h1>${heading}<br><em>${collectionOnly ? 'по форме' : 'верхней одежды'}</em></h1><p>${intro}</p></section>${collectionOnly ? `<section class="section groups-section">${groupLinks()}</section>` : ''}<section class="catalog-page section"><div class="filter-bar" aria-label="Фильтры каталога"><label>Раздел<select data-filter="group"><option value="all">Все разделы</option>${GROUPS.map((group) => `<option value="${group.id}">${esc(group.label)}</option>`).join('')}</select></label><label>Сезон<select data-filter="season"><option value="all">Все сезоны</option><option value="demi">Демисезон</option><option value="winter">Зима</option></select></label><label>Категория<select data-filter="category"><option value="all">Все категории</option><option value="Пальто">Пальто</option><option value="Пальто-халат">Пальто-халаты</option><option value="Пальто-пиджак">Пальто-пиджаки</option><option value="Экошуба">Экошубы</option></select></label><label>Силуэт<select data-filter="silhouette"><option value="all">Все силуэты</option><option value="Классический силуэт">Классика</option><option value="Приталенный силуэт">Приталенный силуэт</option><option value="Прямой крой">Прямой крой</option><option value="Relaxed fit / oversize">Relaxed fit</option></select></label><label>Коллекция<select data-filter="collection"><option value="all">Все коллекции</option><option value="Высокий рост 170+">Высокий рост 170+</option><option value="Классика">Классика</option><option value="Приталенный силуэт">Приталенный силуэт</option><option value="Пальто-халаты">Пальто-халаты</option><option value="Пальто со стойкой">Пальто со стойкой</option><option value="Пальто-пиджаки">Пальто-пиджаки</option><option value="Зимние пальто">Зимние пальто</option><option value="Экошубы">Экошубы</option></select></label><label>Рост<select data-filter="tall"><option value="all">Все модели</option><option value="yes">170+</option></select></label><label>Цена<select data-filter="price"><option value="all">Любая цена</option><option value="10000">до 10 000 ₽</option><option value="14000">до 14 000 ₽</option><option value="16000">до 16 000 ₽</option></select></label></div><p class="catalog-count" data-catalog-count></p><div class="catalog-grid" data-catalog-grid>${products.map((p, i) => productCard(p, i)).join('')}</div></section>`, heading);
  const params = new URLSearchParams(location.search); if (params.get('filter') === 'tall') $('[data-filter="tall"]').value = 'yes'; if (GROUPS.some((group) => group.id === params.get('group'))) $('[data-filter="group"]').value = params.get('group'); if (params.get('type') === 'coats') { document.querySelectorAll('[data-card]').forEach((card) => { if (card.dataset.group.includes('fur')) card.dataset.typeHidden = 'yes'; }); } if (params.get('type') === 'trench') { document.querySelectorAll('[data-card]').forEach((card) => { if (!card.dataset.group.includes('trench')) card.dataset.typeHidden = 'yes'; }); } if (params.get('type') === 'fur') { $('[data-filter="group"]').value = 'fur'; }
  document.querySelectorAll('[data-filter]').forEach((select) => select.addEventListener('change', applyCatalogFilters));
  applyCatalogFilters();
}

function applyCatalogFilters() {
  const filters = [...document.querySelectorAll('[data-filter]')];
  let visible = 0;
  document.querySelectorAll('[data-card]').forEach((card) => {
    const matches = card.dataset.typeHidden !== 'yes' && filters.every((select) => {
      const key = select.dataset.filter;
      const value = select.value;
      if (value === 'all') return true;
      if (key === 'price') return Number(card.dataset.price) > 0 && Number(card.dataset.price) <= Number(value);
      if (key === 'group') return card.dataset.group.split(' ').includes(value);
      return card.dataset[key] === value;
    });
    card.hidden = !matches;
    if (matches) visible += 1;
  });
  $('[data-catalog-count]').textContent = `${visible} ${modelWord(visible)}`;
}

function setMeta(description, ogTitle, ogImage, canonicalPath) {
  const desc = document.querySelector('meta[name="description"]');
  const ogt = document.querySelector('meta[property="og:title"]');
  const ogi = document.querySelector('meta[property="og:image"]');
  const ogd = document.querySelector('meta[property="og:description"]');
  const ogu = document.querySelector('meta[property="og:url"]');
  if (desc) desc.content = description;
  if (ogt) ogt.content = ogTitle;
  if (ogd) ogd.content = description;
  const url = canonicalPath ? (location.origin + canonicalPath) : location.href.split('#')[0];
  if (ogu) ogu.content = url;
  if (ogi && ogImage) ogi.content = /^https?:/.test(ogImage) ? ogImage : (location.origin + ogImage);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.href = url;
}
let activeProduct; let activeColor;
function productPage() {
  const id = new URLSearchParams(location.search).get('id') || 'aura';
  activeProduct = products.find((product) => product.id === id);
  if (!activeProduct) {
    shell('<section class="page-hero"><h1>Модель недоступна</h1><a class="button button--dark" href="/catalog.html">Открыть каталог</a></section>', 'Модель недоступна');
    return;
  }
  activeColor = new URLSearchParams(location.search).get('color') || firstColor(activeProduct).id;
  const color = activeProduct.colors.find((item) => item.id === activeColor) || firstColor(activeProduct);
  activeColor = color.id;
  const detail = `<section class="product-detail section" data-product-detail><div class="product-gallery"><div class="product-gallery__thumbs" data-gallery-thumbs>${galleryThumbs(activeProduct, color)}</div><div class="product-gallery__main" data-gallery-main>${productMedia(coverFile(color), productLabel(activeProduct), 'eager')}</div></div><div class="product-info"><a class="backlink" href="/catalog.html">← Вернуться в каталог</a><p class="eyebrow">${esc(activeProduct.collection)}${activeProduct.tall ? ' / 170+' : ''}</p><h1 data-product-name>${esc(color.name || activeProduct.name)}</h1><p class="product-subtitle" data-product-subtitle>${esc(color.title || activeProduct.title)}</p>${activeProduct.subtitle ? `<p class="product-alternative">${esc(activeProduct.subtitle)}</p>` : ''}${activeProduct.badge ? `<span class="badge badge--dark">${esc(activeProduct.badge)}</span>` : ''}<div class="product-price" data-product-price>${(color.oldPrice || activeProduct.oldPrice) ? `<s class="old-price old-price--dark">${esc(color.oldPrice || activeProduct.oldPrice)}</s> ` : ''}${esc(color.price || activeProduct.price || 'Цена уточняйте')}</div><div class="product-color"><div class="product-color__label"><span>Цвет</span><span data-color-label>${esc(color.label)}</span></div>${swatches(activeProduct, activeColor)}</div><div class="size-row"><label for="size">Размер</label><select id="size" data-size>${sizeOptions(color)}</select></div><p class="availability ${isAvailable(color) ? '' : 'availability--out'}" data-availability>${isAvailable(color) ? 'В наличии' : 'Нет в наличии'}</p><div class="product-actions"><button class="button button--dark" type="button" data-add-to-cart ${canAddToCart(color) ? '' : 'disabled'}>${colorSizes(color).length ? 'Добавить в корзину' : 'Уточните размер'}</button><a class="button button--outline" data-order-link href="${esc(telegramLink(activeProduct, color))}" target="_blank" rel="noopener noreferrer">Уточнить наличие в Telegram <span>↗</span></a>${maxButton('button button--outline', 'Уточнить в MAX')}</div><p class="product-note">🚚 ${esc(C().deliveryNote || 'Бесплатная доставка с примеркой по СПб')} &bull; 💳 Яндекс Сплит без переплаты</p><dl class="product-meta"><div><dt>Длина</dt><dd data-meta="length">${esc(color.length || activeProduct.length || 'Не указано')}</dd></div><div><dt>Состав</dt><dd data-meta="material">${esc(color.material || activeProduct.material || 'Не указан')}</dd></div><div><dt>Размеры</dt><dd data-meta="sizes">${esc(sizeText(color))}</dd></div><div><dt>Сезон</dt><dd>${esc(activeProduct.season || 'Демисезонная модель')}</dd></div></dl><div class="product-description">${String(activeProduct.description || '').split(/\n+/).filter(Boolean).map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')}<ul data-details>${(color.details || activeProduct.details || activeProduct.tags || []).map((item) => `<li>${esc(item)}</li>`).join('')}</ul></div></div></section><section class="product-story section section--brown"><div><p class="eyebrow" data-story-name>${esc(color.name || activeProduct.name)}</p><h2>Форма,<br><em>которую видно.</em></h2></div><p>${esc(String(activeProduct.description || '').split(/\n+/)[0])}${activeProduct.tall ? ' Модели серии созданы с учётом длины для роста 170+.' : ''}</p></section>`;
  const seoCategory = activeProduct.category === 'Экошуба' ? 'экошубу' : 'пальто';
  const seoTitle = `${activeProduct.name} — купить ${seoCategory} в СПб`;
  const seoDesc = `${activeProduct.name} ${activeProduct.title}. ${activeProduct.category}, ${activeProduct.collection}. ${color.price || activeProduct.price || ''}. Купить в шоуруме THE | WESHALKA в Санкт-Петербурге или с доставкой.`;
  shell(detail, seoTitle);
  bindMaxCopy(document, productInquiryMessage(activeProduct, color));
  setMeta(seoDesc, `${activeProduct.name} — THE | WESHALKA`, coverFile(color) ? asset(coverFile(color)) : '/assets/logo/og-cover.png', productPath(activeProduct, color));
}
function splitSizes(list) { return (list || []).flatMap((size) => String(size).split(/[,;|]+/)).map((size) => size.trim()).filter(Boolean); }
function colorSizes(color) { const own = splitSizes(color.sizes); return own.length ? own : splitSizes(activeProduct.sizes); }
function canAddToCart(color) { return isAvailable(color) && colorSizes(color).length > 0; }
function sizeText(color) { return colorSizes(color).join(' | ') || 'Уточняйте в Telegram'; }
function sizeOptions(color) { const sizes = colorSizes(color); return sizes.length ? `<option value="">Выберите размер</option>${sizes.map((size) => `<option value="${esc(size)}">${esc(size)}</option>`).join('')}` : '<option value="">Размеры уточняйте в Telegram</option>'; }
function galleryThumbs(product, color) {
  const files = [...(color.files || []), ...(color.video ? [color.video] : [])];
  return files.map((file, i) => `<button class="product-gallery__thumb ${i === 0 ? 'is-active' : ''}" type="button" data-gallery-thumb data-file="${esc(file)}" aria-label="${esc(`${product.name}, ${color.label}, ${isVideo(file) ? 'видео' : `кадр ${i + 1}`}`)}">${media(file, `${product.name}, ${color.label}, ${isVideo(file) ? 'видео' : `кадр ${i + 1}`}`)}</button>`).join('');
}
function bindGalleryThumbs() { document.querySelectorAll('[data-gallery-thumb]').forEach((button) => button.addEventListener('click', () => setGalleryImage(button))); }
function galleryStep(direction) { const buttons = [...document.querySelectorAll('[data-gallery-thumb]')]; if (!buttons.length) return; const active = buttons.findIndex((button) => button.classList.contains('is-active')); setGalleryImage(buttons[(active + direction + buttons.length) % buttons.length]); }
function bindProductGallery() {
  const main = $('[data-gallery-main]');
  if (!main) return;
  main.setAttribute('role', 'button');
  main.setAttribute('tabindex', '0');
  main.setAttribute('aria-label', 'Фотография модели. Нажмите справа или слева, чтобы листать.');
  bindGalleryThumbs();
  if (main.dataset.bound === 'true') return;
  main.dataset.bound = 'true';
  let pointerStartX = null;
  main.addEventListener('pointerdown', (event) => { pointerStartX = event.clientX; });
  main.addEventListener('pointerup', (event) => { if (pointerStartX === null) return; const delta = event.clientX - pointerStartX; pointerStartX = null; if (Math.abs(delta) > 40) galleryStep(delta < 0 ? 1 : -1); else galleryStep(event.clientX >= main.getBoundingClientRect().left + main.getBoundingClientRect().width * .55 ? 1 : -1); });
  main.addEventListener('pointercancel', () => { pointerStartX = null; });
  main.addEventListener('keydown', (event) => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); galleryStep(event.key === 'ArrowRight' ? 1 : -1); } });
}
function setProductColor(id) {
  const color = activeProduct.colors.find((item) => item.id === id);
  if (!color) return;
  activeColor = id;
  $('[data-gallery-main]').innerHTML = productMedia(coverFile(color), `${activeProduct.name}, ${color.label}`, 'eager');
  $('[data-gallery-thumbs]').innerHTML = galleryThumbs(activeProduct, color);
  bindProductGallery();
  $('[data-color-label]').textContent = color.label;
  $('[data-product-name]').textContent = color.name || activeProduct.name;
  $('[data-product-subtitle]').textContent = color.title || activeProduct.title;
  $('[data-story-name]').textContent = color.name || activeProduct.name;
  const oldPrice = color.oldPrice || activeProduct.oldPrice;
  const price = color.price || activeProduct.price || 'Цена уточняйте';
  $('[data-product-price]').innerHTML = `${oldPrice ? `<s class="old-price old-price--dark">${esc(oldPrice)}</s> ` : ''}${esc(price)}`;
  $('[data-meta="length"]').textContent = color.length || activeProduct.length || 'Не указано';
  $('[data-meta="material"]').textContent = color.material || activeProduct.material || 'Не указан';
  $('[data-meta="sizes"]').textContent = sizeText(color);
  $('[data-size]').innerHTML = sizeOptions(color);
  $('[data-details]').innerHTML = (color.details || activeProduct.details || activeProduct.tags || []).map((item) => `<li>${esc(item)}</li>`).join('');
  $('[data-order-link]').href = telegramLink(activeProduct, color);
  bindMaxCopy(document, productInquiryMessage(activeProduct, color));
  const availability = $('[data-availability]');
  availability.textContent = isAvailable(color) ? 'В наличии' : 'Нет в наличии';
  availability.classList.toggle('availability--out', !isAvailable(color));
  $('[data-add-to-cart]').textContent = colorSizes(color).length ? 'Добавить в корзину' : 'Уточните размер';
  $('[data-add-to-cart]').disabled = !canAddToCart(color);
  updateSwatches($('[data-product-detail]'), color);
  try {
    history.replaceState(null, '', productPath(activeProduct, color));
  } catch {}
}
function setGalleryImage(button) { const main = $('[data-gallery-main]'); const file = button.dataset.file; if (!main || !file) return; main.innerHTML = media(file, `${activeProduct.name}, кадр галереи`, 'eager'); document.querySelectorAll('[data-gallery-thumb]').forEach((item) => item.classList.toggle('is-active', item === button)); }

function simplePage(page) {
  if (page === 'about') aboutPage();
  else if (page === 'contacts') contactsPage();
  else if (page === 'documents') documentsPage();
  else if (page === 'sale') salePage();
  else if (page === 'reviews') reviewsPage();
}

function aboutPage() {
  shell(`<section class="page-hero page-hero--warm"><p class="eyebrow">THE | WESHALKA</p><h1>О нас</h1><p>Верхняя одежда, в которую влюбляешься с первого взгляда.</p></section>
<section class="about-content section">
<div class="about-intro reveal">
<p>Добро пожаловать в наш шоурум женской верхней одежды в самом центре Санкт-Петербурга.</p>
<p>Мы создаём коллекции для тех, кто хочет выглядеть стильно без лишних усилий. Пальто и экошубы, которые легко становятся основой гардероба, сочетаются с любимыми образами и помогают создавать тот самый effortless look.</p>
<p>Мы тщательно выбираем актуальные фасоны, качественные материалы и выразительные силуэты, чтобы верхняя одежда не просто красиво выглядела, а действительно украшала образ и была комфортной каждый день.</p>
</div>

<div class="about-features reveal">
<h2>Почему<br><em>нас выбирают?</em></h2>
<div class="features-grid">
<div class="feature-card"><span class="feature-icon">✦</span><h3>Актуальные модели</h3><p>Современный дизайн, который легко вписывается в гардероб</p></div>
<div class="feature-card"><span class="feature-icon">✦</span><h3>Большой выбор</h3><p>Пальто, экошубы и верхняя одежда на разные сезоны и образы</p></div>
<div class="feature-card"><span class="feature-icon">✦</span><h3>Качественные материалы</h3><p>Внимание к посадке, деталям и комфорту</p></div>
<div class="feature-card"><span class="feature-icon">✦</span><h3>Российское производство</h3><p>Делаем ставку на качество и актуальный дизайн</p></div>
<div class="feature-card"><span class="feature-icon">✦</span><h3>Примерка в шоуруме</h3><p>Можно увидеть модель вживую и выбрать ту самую</p></div>
</div>
</div>
</section>

<section class="about-showroom section section--brown">
<div class="showroom-info reveal">
<p class="eyebrow">Примерить и купить</p>
<h2>Шоурум<br><em>в Петербурге</em></h2>
<div class="showroom-details">
${showroomDetails()}
</div>
<p>Приезжайте в шоурум, чтобы посмотреть коллекцию вживую, примерить разные модели и найти своё идеальное пальто или экошубу.</p>
<p>Не знаете, какую модель выбрать? Мы поможем подобрать верхнюю одежду под ваш стиль, гардероб и образ жизни.</p>
</div>
</section>

<section class="about-delivery section">
<div class="delivery-grid reveal">
<div class="delivery-card"><strong>🚚 Бесплатная доставка</strong><p>С примеркой по Санкт-Петербургу</p></div>
<div class="delivery-card"><strong>💳 Яндекс Сплит</strong><p>Оплата без переплаты — делите на части</p></div>
</div>
</section>

<section class="about-social section">
<div class="reveal">
<h2>Будьте<br><em>с нами</em></h2>
<p>Следите за новинками, новыми поступлениями, образами и актуальными моделями в наших социальных сетях.</p>
<div class="about-social-links">
<a class="contact-cta" href="${esc(C().vk || 'https://vk.ru/club161262776')}" target="_blank" rel="noopener noreferrer"><span>ВКонтакте</span><b>↗</b></a>
<a class="contact-cta contact-cta--secondary" href="${esc(C().telegramChannel || 'https://t.me/The_weshalka')}" target="_blank" rel="noopener noreferrer"><span>Telegram</span><b>↗</b></a>
</div>
<p style="margin-top:1.5rem;color:var(--muted);font-size:13px">Подписывайтесь, чтобы первыми узнавать о новых моделях пальто и экошуб, поступлениях и коллекциях.</p>
</div>
</section>

<section class="about-legal section">
<div class="reveal">
<p class="eyebrow">Реквизиты</p>
<p>ИП Гриднева Гулафруз<br>ИНН 745211657800<br>ОГРНИП 318784700342204</p>
</div>
</section>`, 'О нас');
}

function contactsPage() {
  shell(`<section class="contact-page section section--brown"><p class="eyebrow">THE | WESHALKA / 05</p><h1>Контакты</h1><p>Уточнить наличие, выбрать цвет и узнать актуальные условия заказа.</p>

<div class="contact-showroom">
<div class="showroom-block">
<h2 style="font-size:clamp(32px,5vw,48px)">Шоурум</h2>
<div class="showroom-details showroom-details--light">
${showroomDetails()}
</div>
<div class="showroom-video">
<p class="eyebrow" style="margin-top:2rem">Видео-инструкция</p>
<video src="${esc(asset(C().showroomVideo || 'showroom-directions.mp4'))}" controls playsinline preload="metadata" style="width:100%;max-width:480px;border-radius:12px;margin-top:12px" aria-label="Как найти шоурум THE | WESHALKA"></video>
</div>
</div>
</div>

<div class="contact-links"><a class="contact-cta" href="${esc(C().telegramOrder || 'https://t.me/sharp_fin')}" target="_blank" rel="noopener noreferrer"><span>Написать в Telegram</span><b>↗</b></a>${maxButton()}<a class="contact-cta contact-cta--secondary" href="${waLink()}" target="_blank" rel="noopener noreferrer"><span>Написать в WhatsApp *</span><b>↗</b></a></div>
<div class="contact-socials"><a href="${esc(C().telegramChannel || 'https://t.me/The_weshalka')}" target="_blank" rel="noopener noreferrer" class="contact-social-link">Telegram-канал ↗</a><a href="${esc(C().vk || 'https://vk.ru/club161262776')}" target="_blank" rel="noopener noreferrer" class="contact-social-link">ВКонтакте ↗</a></div>
<p class="meta-disclaimer">* WhatsApp — продукт компании Meta Platforms Inc., признанной экстремистской организацией на территории Российской Федерации.</p></section>`, 'Контакты');
}

function documentsPage() {
  shell(`<section class="page-hero"><p class="eyebrow">THE | WESHALKA</p><h1>Документы</h1><p>Актуальные условия заказа, доставки, оплаты, возврата и обработки персональных данных.</p></section>
<section class="documents-page section">
<div class="documents-grid">
<a class="document-card" href="/privacy.html">
<span class="doc-icon">📄</span>
<div><strong>Политика конфиденциальности</strong><p>Порядок обработки и защиты персональных данных</p></div>
</a>
<a class="document-card" href="/offer.html">
<span class="doc-icon">📄</span>
<div><strong>Оферта</strong><p>Условия заключения договора купли-продажи товаров</p></div>
</a>
<a class="document-card" href="/delivery.html">
<span class="doc-icon">📄</span>
<div><strong>Доставка заказа</strong><p>Способы и условия доставки по России</p></div>
</a>
<a class="document-card" href="/payment.html">
<span class="doc-icon">📄</span>
<div><strong>Способы оплаты</strong><p>Оплата банковской картой, через СБП и по счёту</p></div>
</a>
<a class="document-card" href="/returns.html">
<span class="doc-icon">📄</span>
<div><strong>Обмен и возврат</strong><p>Условия возврата товара и денежных средств</p></div>
</a>
<a class="document-card" href="/personal-data.html">
<span class="doc-icon">📄</span>
<div><strong>Согласие на обработку персональных данных</strong><p>Форма согласия пользователя сайта</p></div>
</a>
</div>
<div class="documents-note">
<p>Все документы доступны для ознакомления на сайте.</p>
<p>По вопросам обработки персональных данных обращайтесь: <strong>${esc(C().privacyEmail || 'gridnevagulya@gmail.com')}</strong></p>
</div>
</section>`, 'Документы');
}

function salePage() {
  const items = site.sale?.items || [];
  const body = items.length
    ? `<div class="sale-grid">${items.map((item) => `<article class="sale-card">${item.image ? `<img src="${esc(asset(item.image))}" alt="${esc(item.title || '')}" loading="lazy">` : ''}<h2>${esc(item.title || '')}</h2>${item.text ? `<p>${esc(item.text)}</p>` : ''}${item.link ? `<a class="underlink" href="${esc(item.link)}">Подробнее <span>↗</span></a>` : ''}</article>`).join('')}</div>`
    : `<p style="font-size:18px;color:var(--muted);max-width:500px;margin:0 auto">${esc(site.sale?.emptyText || 'Следите за обновлениями — скоро здесь появятся актуальные акции и специальные предложения.')}</p>`;
  shell(`<section class="page-hero"><p class="eyebrow">THE | WESHALKA</p><h1>Акции</h1><p>${esc(site.sale?.intro || 'Специальные предложения и скидки на верхнюю одежду.')}</p></section>
<section class="section" style="text-align:center;padding:80px 7vw">
${body}
<a class="button button--dark" href="/catalog.html" style="margin-top:2rem">Перейти в каталог</a>
</section>`, 'Акции');
}
function reviewsPage() {
  const items = site.reviews?.items || [];
  const list = items.length
    ? `<div class="reviews-grid">${items.map((review) => `<article class="review-card"><div class="review-stars">${'★'.repeat(Math.max(1, Math.min(5, Number(review.rating) || 5)))}</div><p class="review-text">${esc(review.text || '')}</p><div class="review-author"><strong>${esc(review.name || '')}</strong>${review.city ? `<span>${esc(review.city)}</span>` : ''}</div></article>`).join('')}</div>`
    : '<p class="review-empty">Отзывы скоро появятся. Поделиться впечатлениями о покупке можно в Telegram.</p>';
  shell(`<section class="page-hero"><p class="eyebrow">THE | WESHALKA / 04</p><h1>Отзывы<br><em>клиентов</em></h1><p>${esc(site.reviews?.intro || '')}</p></section><section class="reviews-page section">${list}<a class="button button--dark" href="${esc(C().telegramOrder || 'https://t.me/sharp_fin')}" target="_blank" rel="noopener noreferrer" style="margin-top:2rem">Написать в Telegram <span>↗</span></a></section>`, 'Отзывы');
}
function showroomDetails() {
  const c = C();
  return `<div class="showroom-detail"><strong>📍 Адрес</strong><p>${esc(c.address || '')}<br>${esc(c.metro || '')}</p></div>
<div class="showroom-detail"><strong>🕒 Режим работы</strong><p>${esc(c.hours || '')}<br>${esc(c.hoursNote || '')}</p></div>
<div class="showroom-detail"><strong>🚶 Как нас найти</strong><p>${esc(c.directions || '')}</p></div>`;
}
function copyText(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try { document.execCommand('copy'); } catch {}
  area.remove();
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => {});
}
function bindMaxCopy(root = document, message = '') {
  root.querySelectorAll('[data-max-copy]').forEach((button) => {
    button._maxMessage = message;
    if (button._boundMax) return;
    button._boundMax = true;
    button.addEventListener('click', async () => {
      const phone = button.dataset.maxCopy;
      const msg = button._maxMessage;
      copyText(msg ? `${phone}\n${msg}` : phone);
      const label = button.querySelector('span');
      if (label) {
        const orig = label.textContent;
        label.textContent = msg ? 'Ссылка и детали скопированы — вставьте в MAX' : 'Номер скопирован — найдите нас в MAX';
        setTimeout(() => { label.textContent = orig; }, 3000);
      }
    });
  });
}

async function init() {
  try {
    loadCart();
    const [catalogResponse, siteResponse] = await Promise.all([
      fetch('/data/catalog.json', { cache: 'no-cache' }),
      fetch('/data/site.json', { cache: 'no-cache' })
    ]);
    const catalog = await catalogResponse.json();
    try { site = Object.assign(site, await siteResponse.json()); } catch {}
    products = (catalog.products || [])
      .filter((product) => !product.hidden && (product.colors || []).length)
      .map((product) => ({
        ...product,
        groups: product.groups || [],
        tall: (product.groups || []).includes('tall'),
        colors: catalogColors(product.colors)
      }))
      .filter((product) => product.colors.length > 0);
    collectPosters();
    bindVideoFallback();
    const page = document.body.dataset.page;
    if (page === 'home') homePage();
    else if (page === 'catalog') catalogPage(false);
    else if (page === 'collection') catalogPage(true);
    else if (page === 'product') productPage();
    else simplePage(page);
  } catch (error) {
    console.error('THE | WESHALKA data error', error);
    document.body.innerHTML = '<main class="error-page"><h1>Каталог временно недоступен</h1><a href="/">Вернуться на главную</a></main>';
  }
}
document.addEventListener('DOMContentLoaded', init);
