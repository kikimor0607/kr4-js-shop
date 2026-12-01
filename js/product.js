// Страница товара: данные берутся из массива по id из адреса (product.html?id=3).

const productRoot = document.querySelector('[data-product-root]');

if (productRoot) {
  const id = Number(new URLSearchParams(window.location.search).get('id')) || 1;
  const item = findProductById(id);

  if (!item) {
    productRoot.hidden = true;
    document.querySelector('[data-product-missing]').hidden = false;
    document.querySelector('[data-product-crumb]').textContent = 'Товар не найден';
    document.title = 'Товар не найден | Зерно';
  } else {
    renderProductPage(item);
  }
}

function renderProductPage(item) {
  const q = (selector) => document.querySelector(selector);

  document.title = `${item.title} | Зерно`;
  q('[data-product-crumb]').textContent = item.title;
  q('[data-product-title]').textContent = item.title;
  q('[data-product-category]').textContent = `${CATEGORY_LABELS[item.category]} · ${item.roast}`;
  q('[data-product-rating]').textContent = `Рейтинг ${String(item.rating).replace('.', ',')} из 5, отзывов: ${item.reviews}`;
  q('[data-product-about]').textContent = item.about;
  q('[data-product-caption]').textContent = `Характеристики: ${item.title}`;

  // фото и бейдж
  const gallery = q('[data-product-gallery]');
  const badgeText = !item.isAvailable ? 'Нет в наличии'
    : item.discountPercent > 0 ? `−${item.discountPercent}%` : item.badge;
  if (badgeText) {
    gallery.append(createElement('span', 'product-detail__badge', badgeText));
  }
  const picture = createProductPicture(item, 'product-detail__image', '(min-width: 768px) 50vw, 100vw');
  picture.querySelector('img').loading = 'eager';
  gallery.append(picture);

  q('[data-product-price]').append(
    createPrice(item, 'product-detail__price', 'product-card__price-old', 'product-detail__unit')
  );

  const stock = q('[data-product-stock]');
  stock.textContent = item.isAvailable ? 'В наличии' : 'Нет в наличии, ожидаем новую партию';
  stock.classList.toggle('product-detail__stock--out', !item.isAvailable);

  // таблица характеристик
  const rows = item.specs.map(([name, value]) => {
    const row = document.createElement('tr');
    const th = createElement('th', 'spec-table__name', name);
    th.scope = 'row';
    row.append(th, createElement('td', 'spec-table__value', value));
    return row;
  });
  q('[data-product-specs]').replaceChildren(...rows);

  // количество и кнопки
  const qtyInput = q('#product-qty');
  const addButton = q('[data-product-add]');
  const quickButton = q('[data-product]');
  quickButton.dataset.product = item.title;

  if (!item.isAvailable) {
    addButton.disabled = true;
    addButton.textContent = 'Нет в наличии';
    qtyInput.disabled = true;
    document.querySelectorAll('[data-qty-step]').forEach((button) => { button.disabled = true; });
    quickButton.textContent = 'Сообщить о поступлении';
  }

  document.querySelectorAll('[data-qty-step]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = Number(qtyInput.value) + Number(button.dataset.qtyStep);
      qtyInput.value = Math.min(20, Math.max(1, next));
    });
  });

  addButton.addEventListener('click', () => {
    const qty = Math.min(20, Math.max(1, Math.floor(Number(qtyInput.value)) || 1));
    qtyInput.value = qty;
    addToCart(item.id, qty);
    showNotice(`«${item.title}» × ${qty} добавлен в корзину`);
  });

  // похожие товары: сначала та же категория, потом остальные
  const related = sortProducts(
    products.filter((other) => other.id !== item.id && other.isAvailable),
    'rating-desc'
  ).sort((a, b) => (b.category === item.category) - (a.category === item.category)).slice(0, 3);
  renderProducts(q('[data-related-container]'), related);
}
