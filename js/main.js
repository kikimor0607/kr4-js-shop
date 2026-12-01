// Общая логика сайта: функции для товара, обработка форм,
// кнопки, которые раскрывают меню и фильтры на телефоне.

console.log('Файл main.js подключён');

// ---------- Функции для работы с товаром ----------
function formatPrice(price) {
  return `${price.toLocaleString('ru-RU')} ₽`;
}

function calculateDiscount(price, discountPercent) {
  return Math.round(price * discountPercent / 100);
}

function calculateFinalPrice(price, discountPercent) {
  return price - calculateDiscount(price, discountPercent);
}

function getProductStatus(item) {
  if (item.isAvailable) {
    return 'В наличии';
  }
  return 'Нет в наличии';
}

function createProductSummary(item) {
  const finalPrice = calculateFinalPrice(item.price, item.discountPercent);
  return `${item.title}: ${formatPrice(finalPrice)}. Статус: ${getProductStatus(item)}.`;
}

// ---------- Функции для массива товаров ----------
function getProductTitles(items) {
  return items.map((item) => item.title);
}

function getAvailableProducts(items) {
  return items.filter((item) => item.isAvailable);
}

function searchProducts(items, query) {
  const text = query.trim().toLowerCase();
  return items.filter((item) => item.title.toLowerCase().includes(text));
}

function filterByCategory(items, category) {
  if (category === 'all') {
    return items;
  }
  return items.filter((item) => item.category === category);
}

// Сортируем копию массива, чтобы не менять исходный порядок товаров.
function sortByPrice(items, direction) {
  return [...items].sort((a, b) => {
    const diff = calculateFinalPrice(a.price, a.discountPercent) - calculateFinalPrice(b.price, b.discountPercent);
    return direction === 'desc' ? -diff : diff;
  });
}

function findProductById(items, id) {
  return items.find((item) => item.id === id);
}

function getTotalPrice(items) {
  return items.reduce((sum, item) => sum + calculateFinalPrice(item.price, item.discountPercent), 0);
}

function countAvailable(items) {
  return getAvailableProducts(items).length;
}

function getAveragePrice(items) {
  if (items.length === 0) {
    return 0;
  }
  return Math.round(getTotalPrice(items) / items.length);
}

// Поиск, фильтр и сортировка вместе.
function getVisibleProducts(items, { query = '', category = 'all', sort = 'price-asc' } = {}) {
  const found = searchProducts(items, query);
  const filtered = filterByCategory(found, category);
  return sortByPrice(filtered, sort === 'price-desc' ? 'desc' : 'asc');
}

// Проверка в консоли.
console.table(products);
console.log('Названия:', getProductTitles(products));
console.log('Моносорта дешевле первыми:', getVisibleProducts(products, { category: 'mono' }));
console.log('Поиск «колумбия»:', searchProducts(products, 'колумбия'));
console.log('Товар с id 3:', findProductById(products, 3));

// Вывод на страницу только через textContent: так текст не превращается в HTML.
const jsMessage = document.querySelector('.js-message');
const productOutput = document.querySelector('.product-output');

if (jsMessage) {
  jsMessage.textContent = `JavaScript подключён. Товаров в массиве: ${products.length}.`;
}

if (productOutput) {
  const cheapest = sortByPrice(products, 'asc')[0];
  productOutput.textContent = [
    `В наличии: ${countAvailable(products)} из ${products.length}`,
    `Средняя цена: ${formatPrice(getAveragePrice(products))}`,
    `Сумма всех товаров: ${formatPrice(getTotalPrice(products))}`,
    `Самый недорогой: ${createProductSummary(cheapest)}`
  ].join('\n');
}

// ---------- Формы заявки и обратной связи ----------
document.querySelectorAll('.order-form').forEach((form) => {
  const successMessage = form.querySelector('.order-form__success');

  form.addEventListener('submit', (event) => {
    // Backend пока не подключён, поэтому отменяем стандартную отправку.
    event.preventDefault();

    const fields = Array.from(form.elements).filter((element) => element.willValidate);
    fields.forEach((field) => field.removeAttribute('aria-invalid'));

    if (!form.checkValidity()) {
      fields
        .filter((field) => !field.checkValidity())
        .forEach((field) => field.setAttribute('aria-invalid', 'true'));
      form.reportValidity();
      return;
    }

    form.reset();
    if (successMessage) {
      successMessage.hidden = false;
    }
  });

  // При повторном вводе скрываем старое сообщение и подсветку ошибки.
  form.addEventListener('input', (event) => {
    event.target.removeAttribute('aria-invalid');
    if (successMessage) {
      successMessage.hidden = true;
    }
  });
});

// ---------- Меню и фильтры на телефоне ----------
// Кнопка с data-toggle раскрывает блок, id которого указан в aria-controls.
const toggles = document.querySelectorAll('[data-toggle]');

function setOpen(button, isOpen) {
  const target = document.getElementById(button.getAttribute('aria-controls'));
  button.setAttribute('aria-expanded', String(isOpen));
  target.classList.toggle('is-open', isOpen);
}

toggles.forEach((button) => {
  button.addEventListener('click', () => {
    setOpen(button, button.getAttribute('aria-expanded') !== 'true');
  });
});

// Esc закрывает открытое меню и возвращает фокус на кнопку.
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') {
    return;
  }
  toggles.forEach((button) => {
    if (button.getAttribute('aria-expanded') === 'true') {
      setOpen(button, false);
      button.focus();
    }
  });
});
