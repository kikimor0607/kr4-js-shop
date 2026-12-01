// Каталог: функции для массива товаров, создание карточек,
// поиск, фильтр, сортировка и вывод на страницу.

// ---------- Цены ----------
function formatPrice(price) {
  return `${price.toLocaleString('ru-RU')} ₽`;
}

function getFinalPrice(item) {
  return Math.round(item.price * (100 - item.discountPercent) / 100);
}

// ---------- Поиск, фильтр, сортировка ----------
function searchProducts(items, query) {
  const text = query.trim().toLowerCase();
  if (text === '') {
    return items;
  }
  return items.filter((item) => item.title.toLowerCase().includes(text));
}

function filterByCategory(items, category) {
  if (category === 'all') {
    return items;
  }
  return items.filter((item) => item.category === category);
}

function filterAvailable(items, onlyAvailable) {
  return onlyAvailable ? items.filter((item) => item.isAvailable) : items;
}

// Сортируем копию массива, чтобы исходный порядок в data.js не менялся.
function sortProducts(items, sort) {
  const copy = [...items];
  if (sort === 'price-asc') {
    copy.sort((a, b) => getFinalPrice(a) - getFinalPrice(b));
  } else if (sort === 'price-desc') {
    copy.sort((a, b) => getFinalPrice(b) - getFinalPrice(a));
  } else if (sort === 'title-asc') {
    copy.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  } else if (sort === 'rating-desc') {
    copy.sort((a, b) => b.rating - a.rating);
  }
  return copy;
}

function findProductById(id) {
  return products.find((item) => item.id === id);
}

// ---------- Карточка товара ----------
// Все тексты ставим через textContent, без innerHTML.
function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function createProductPicture(item, imageClass, sizes) {
  const base = `images/products/${item.image}`;
  const picture = document.createElement('picture');

  const source = document.createElement('source');
  source.type = 'image/webp';
  source.srcset = `${base}-400.webp 400w, ${base}-800.webp 800w`;
  source.sizes = sizes;

  const img = createElement('img', imageClass);
  img.src = `${base}-800.jpg`;
  img.srcset = `${base}-400.jpg 400w, ${base}-800.jpg 800w`;
  img.sizes = sizes;
  img.alt = item.title;
  img.width = 800;
  img.height = 600;
  img.loading = 'lazy';

  picture.append(source, img);
  return picture;
}

function createPrice(item, priceClass, oldClass, unitClass) {
  const price = createElement('p', priceClass);
  if (item.discountPercent > 0) {
    price.append(createElement('s', oldClass, formatPrice(item.price)), ' ');
  }
  price.append(formatPrice(getFinalPrice(item)), ' ', createElement('span', unitClass, `/ ${item.unit}`));
  return price;
}

function createProductCard(item) {
  const card = createElement('article', 'product-card');
  card.dataset.id = item.id;

  // бейдж и модификатор карточки
  let badgeText = item.badge;
  if (!item.isAvailable) {
    card.classList.add('product-card--soldout');
    badgeText = 'Нет в наличии';
  } else if (item.discountPercent > 0) {
    card.classList.add('product-card--discount');
    badgeText = `−${item.discountPercent}%`;
  } else if (item.badge === 'Хит') {
    card.classList.add('product-card--hit');
  } else if (item.badge === 'Новинка') {
    card.classList.add('product-card--new');
  }
  if (badgeText) {
    card.append(createElement('span', 'product-card__badge', badgeText));
  }

  card.append(createProductPicture(item, 'product-card__image',
    '(min-width: 1024px) 340px, (min-width: 768px) 50vw, 100vw'));

  const body = createElement('div', 'product-card__body');
  body.append(
    createElement('p', 'product-card__category', `${CATEGORY_LABELS[item.category]} · ${item.roast}`),
    createElement('h3', 'product-card__title', item.title),
    createElement('p', 'product-card__description', item.description),
    createPrice(item, 'product-card__price', 'product-card__price-old', 'product-card__unit')
  );

  const actions = createElement('div', 'product-card__actions');
  const more = createElement('a', 'button button--secondary', 'Подробнее');
  more.href = `product.html?id=${item.id}`;
  more.append(createElement('span', 'visually-hidden', `: ${item.title}`));

  const buy = createElement('button', 'button product-card__button');
  buy.type = 'button';
  buy.dataset.action = 'add-to-cart';
  buy.dataset.id = item.id;
  if (item.isAvailable) {
    buy.append('В корзину', createElement('span', 'visually-hidden', `: ${item.title}`));
  } else {
    buy.textContent = 'Нет в наличии';
    buy.disabled = true;
  }

  actions.append(more, buy);
  body.append(actions);
  card.append(body);
  return card;
}

function renderProducts(container, items) {
  container.replaceChildren(...items.map(createProductCard));
}

// ---------- Страница каталога ----------
const catalogContainer = document.querySelector('[data-products-container]');

if (catalogContainer) {
  const searchInput = document.getElementById('catalog-search');
  const categorySelect = document.getElementById('category-filter');
  const availableCheckbox = document.getElementById('available-filter');
  const sortSelect = document.getElementById('sort-select');
  const filtersForm = document.querySelector('[data-catalog-form]');
  const countElement = document.querySelector('[data-catalog-count]');
  const emptyElement = document.querySelector('[data-catalog-empty]');
  const resetButton = document.querySelector('[data-catalog-reset]');

  // Категорию можно передать в адресе: catalog.html?category=blend
  const params = new URLSearchParams(window.location.search);
  if (CATEGORY_LABELS[params.get('category')]) {
    categorySelect.value = params.get('category');
  }

  function getCountText(count) {
    const last = count % 10;
    const lastTwo = count % 100;
    let word = 'товаров';
    if (last === 1 && lastTwo !== 11) {
      word = 'товар';
    } else if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) {
      word = 'товара';
    }
    return `Найдено: ${count} ${word}`;
  }

  function updateCatalog() {
    let visible = searchProducts(products, searchInput.value);
    visible = filterByCategory(visible, categorySelect.value);
    visible = filterAvailable(visible, availableCheckbox.checked);
    visible = sortProducts(visible, sortSelect.value);

    renderProducts(catalogContainer, visible);
    countElement.textContent = getCountText(visible.length);
    emptyElement.hidden = visible.length > 0;
  }

  function resetFilters() {
    filtersForm.reset();
    sortSelect.value = 'default';
    updateCatalog();
    searchInput.focus();
  }

  searchInput.addEventListener('input', updateCatalog);
  categorySelect.addEventListener('change', updateCatalog);
  availableCheckbox.addEventListener('change', updateCatalog);
  sortSelect.addEventListener('change', updateCatalog);

  // reset формы срабатывает до очистки полей, поэтому обновляем на следующем шаге
  filtersForm.addEventListener('reset', () => setTimeout(updateCatalog));
  filtersForm.addEventListener('submit', (event) => event.preventDefault());
  resetButton.addEventListener('click', resetFilters);

  updateCatalog();
}

// ---------- Популярное на главной ----------
const popularContainer = document.querySelector('[data-popular-container]');

if (popularContainer) {
  const popular = sortProducts(products.filter((item) => item.isAvailable), 'rating-desc').slice(0, 3);
  renderProducts(popularContainer, popular);
}

// ---------- Кнопки в карточках ----------
// Карточки создаются динамически, поэтому слушаем клик на документе
// и проверяем, по какой кнопке кликнули (делегирование событий).
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action="add-to-cart"]');
  if (!button) {
    return;
  }
  const item = findProductById(Number(button.dataset.id));
  addToCart(item.id);
  showNotice(`«${item.title}» добавлен в корзину`);
});
