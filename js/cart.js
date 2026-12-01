// Корзина: хранится в localStorage как массив [{ id, qty }].
// Здесь же счётчик в шапке, страница cart.html и связь с формой заказа.

const CART_KEY = 'zerno-cart';
const PROMO_KEY = 'zerno-promo';
const MAX_QTY = 20;
const FREE_DELIVERY_FROM = 2000;
const DELIVERY_PRICE = 300;
const PROMO_CODES = {
  FIRST10: { percent: 10, minSum: 1500 }
};

// ---------- Хранение ----------
// Данные из localStorage могли быть изменены вручную, поэтому проверяем их.
function loadCart() {
  try {
    const data = JSON.parse(localStorage.getItem(CART_KEY));
    if (!Array.isArray(data)) {
      return [];
    }
    return data.filter((line) => findProductById(line.id) && Number.isInteger(line.qty) && line.qty > 0);
  } catch {
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // в приватном режиме localStorage может быть недоступен
  }
  updateCartCounter();
}

function addToCart(id, qty = 1) {
  const cart = loadCart();
  const line = cart.find((item) => item.id === id);
  if (line) {
    line.qty = Math.min(MAX_QTY, line.qty + qty);
  } else {
    cart.push({ id, qty: Math.min(MAX_QTY, qty) });
  }
  saveCart(cart);
}

function setQuantity(id, qty) {
  const cart = loadCart();
  const line = cart.find((item) => item.id === id);
  if (line) {
    line.qty = Math.min(MAX_QTY, Math.max(1, qty));
    saveCart(cart);
  }
}

function removeFromCart(id) {
  saveCart(loadCart().filter((item) => item.id !== id));
}

function clearCart() {
  saveCart([]);
}

function getPromoCode() {
  try {
    return localStorage.getItem(PROMO_KEY) || '';
  } catch {
    return '';
  }
}

function setPromoCode(code) {
  try {
    localStorage.setItem(PROMO_KEY, code);
  } catch {
    // ничего страшного: промокод просто не сохранится
  }
}

// ---------- Расчёты ----------
function getCartLines() {
  return loadCart().map((line) => {
    const item = findProductById(line.id);
    return { item, qty: line.qty, sum: getFinalPrice(item) * line.qty };
  });
}

function getCartCount() {
  return loadCart().reduce((count, line) => count + line.qty, 0);
}

function calculateTotals(lines, promoCode) {
  const subtotal = lines.reduce((sum, line) => sum + line.sum, 0);
  const promo = PROMO_CODES[promoCode];
  const discount = promo && subtotal >= promo.minSum ? Math.round(subtotal * promo.percent / 100) : 0;
  const afterDiscount = subtotal - discount;
  let delivery = 0;
  if (lines.length > 0 && afterDiscount < FREE_DELIVERY_FROM) {
    delivery = DELIVERY_PRICE;
  }
  return { subtotal, discount, delivery, total: afterDiscount + delivery };
}

// ---------- Счётчик в шапке ----------
function updateCartCounter() {
  const count = getCartCount();
  document.querySelectorAll('[data-cart-count]').forEach((counter) => {
    counter.textContent = count;
    counter.hidden = count === 0;
  });
}

updateCartCounter();

// корзина могла измениться в соседней вкладке
window.addEventListener('storage', (event) => {
  if (event.key === CART_KEY) {
    updateCartCounter();
    if (typeof renderCartPage === 'function') {
      renderCartPage();
    }
  }
});

// ---------- Страница корзины ----------
const cartList = document.querySelector('[data-cart-list]');
let renderCartPage;

if (cartList) {
  const q = (selector) => document.querySelector(selector);
  const promoForm = q('[data-promo-form]');
  const promoInput = q('#promo-code');
  const promoMessage = q('[data-promo-message]');

  function createQuantityControl(line) {
    const wrapper = createElement('div', 'quantity');
    const minus = createElement('button', 'quantity__button', '−');
    minus.type = 'button';
    minus.dataset.cartAction = 'decrease';
    minus.setAttribute('aria-label', `Уменьшить количество: ${line.item.title}`);
    minus.disabled = line.qty <= 1;

    const input = createElement('input', 'quantity__input');
    input.type = 'number';
    input.min = 1;
    input.max = MAX_QTY;
    input.value = line.qty;
    input.dataset.cartAction = 'set';
    input.setAttribute('aria-label', `Количество: ${line.item.title}`);

    const plus = createElement('button', 'quantity__button', '+');
    plus.type = 'button';
    plus.dataset.cartAction = 'increase';
    plus.setAttribute('aria-label', `Увеличить количество: ${line.item.title}`);
    plus.disabled = line.qty >= MAX_QTY;

    wrapper.append(minus, input, plus);
    return wrapper;
  }

  function createCartItem(line) {
    const { item } = line;
    const li = createElement('li', 'cart-item');
    li.dataset.id = item.id;

    const picture = createProductPicture(item, 'cart-item__image', '96px');

    const info = createElement('div', 'cart-item__info');
    const title = createElement('a', 'cart-item__title', item.title);
    title.href = `product.html?id=${item.id}`;
    info.append(
      title,
      createElement('p', 'cart-item__meta', `${CATEGORY_LABELS[item.category]} · ${item.unit}`),
      createElement('p', 'cart-item__price', `${formatPrice(getFinalPrice(item))} за шт.`)
    );

    const remove = createElement('button', 'cart-item__remove', '×');
    remove.type = 'button';
    remove.dataset.cartAction = 'remove';
    remove.setAttribute('aria-label', `Удалить из корзины: ${item.title}`);

    li.append(picture, info, createQuantityControl(line),
      createElement('p', 'cart-item__sum', formatPrice(line.sum)), remove);
    return li;
  }

  renderCartPage = function () {
    const lines = getCartLines();
    const totals = calculateTotals(lines, getPromoCode());
    const isEmpty = lines.length === 0;

    cartList.replaceChildren(...lines.map(createCartItem));
    q('[data-cart-empty]').hidden = !isEmpty;
    q('[data-cart-summary]').hidden = isEmpty;

    q('[data-cart-qty]').textContent = getCartCount();
    q('[data-cart-subtotal]').textContent = formatPrice(totals.subtotal);
    q('[data-cart-discount-row]').hidden = totals.discount === 0;
    q('[data-cart-discount]').textContent = `−${formatPrice(totals.discount)}`;
    q('[data-cart-delivery]').textContent = totals.delivery === 0 ? 'Бесплатно' : formatPrice(totals.delivery);
    q('[data-cart-total]').textContent = formatPrice(totals.total);

    const left = FREE_DELIVERY_FROM - (totals.subtotal - totals.discount);
    q('[data-delivery-note]').textContent = left > 0
      ? `До бесплатной доставки осталось ${formatPrice(left)}.`
      : 'Доставка по Москве бесплатная.';
  };

  // клики по кнопкам внутри списка: один обработчик на весь список
  cartList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-cart-action]');
    if (!button) {
      return;
    }
    const id = Number(button.closest('.cart-item').dataset.id);
    const line = loadCart().find((item) => item.id === id);

    if (button.dataset.cartAction === 'remove') {
      removeFromCart(id);
      showNotice(`«${findProductById(id).title}» удалён из корзины`);
    } else if (button.dataset.cartAction === 'increase') {
      setQuantity(id, line.qty + 1);
    } else if (button.dataset.cartAction === 'decrease') {
      setQuantity(id, line.qty - 1);
    }
    renderCartPage();
  });

  cartList.addEventListener('change', (event) => {
    if (event.target.dataset.cartAction !== 'set') {
      return;
    }
    const id = Number(event.target.closest('.cart-item').dataset.id);
    setQuantity(id, Math.floor(Number(event.target.value)) || 1);
    renderCartPage();
  });

  promoForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const code = promoInput.value.trim().toUpperCase();
    const promo = PROMO_CODES[code];
    const { subtotal } = calculateTotals(getCartLines(), '');

    promoMessage.classList.remove('cart-promo__message--error');
    if (code === '') {
      setPromoCode('');
      promoMessage.textContent = 'Промокод убран.';
    } else if (!promo) {
      promoMessage.textContent = 'Такого промокода нет.';
      promoMessage.classList.add('cart-promo__message--error');
    } else if (subtotal < promo.minSum) {
      setPromoCode(code);
      promoMessage.textContent = `Промокод сохранён, скидка ${promo.percent}% начнёт действовать от ${formatPrice(promo.minSum)}.`;
    } else {
      setPromoCode(code);
      promoMessage.textContent = `Промокод применён: скидка ${promo.percent}%.`;
    }
    renderCartPage();
  });

  q('[data-cart-clear]').addEventListener('click', () => {
    clearCart();
    renderCartPage();
    showNotice('Корзина очищена');
  });

  promoInput.value = getPromoCode();
  renderCartPage();
}

// ---------- Форма заказа ----------
// Если в корзине есть товары, форма оформляет их, а не один товар из списка.
const orderCartBox = document.querySelector('[data-order-cart]');

if (orderCartBox) {
  const form = document.querySelector('.order-form--card');
  const productSelect = document.getElementById('order-product');
  const successMessage = form.querySelector('.order-form__success');

  function showOrderCart() {
    const lines = getCartLines();
    const hasCart = lines.length > 0;
    const totals = calculateTotals(lines, getPromoCode());

    orderCartBox.hidden = !hasCart;
    productSelect.closest('.order-form__field').hidden = hasCart;
    productSelect.required = !hasCart;
    productSelect.disabled = hasCart;

    if (hasCart) {
      const list = orderCartBox.querySelector('[data-order-cart-list]');
      list.replaceChildren(...lines.map((line) =>
        createElement('li', 'order-cart__item', `${line.item.title} × ${line.qty} = ${formatPrice(line.sum)}`)));
      orderCartBox.querySelector('[data-order-cart-total]').textContent = `Итого с доставкой: ${formatPrice(totals.total)}`;
    }
  }

  // validation.js отправляет событие form:valid, когда все поля заполнены верно
  form.addEventListener('form:valid', () => {
    const lines = getCartLines();
    const orderNumber = Math.floor(1000 + Math.random() * 9000);

    if (lines.length > 0) {
      const { total } = calculateTotals(lines, getPromoCode());
      successMessage.textContent = `Заказ №${orderNumber} на ${formatPrice(total)} оформлен. Менеджер перезвонит в течение 30 минут.`;
      clearCart();
      setPromoCode('');
    } else {
      successMessage.textContent = `Заявка №${orderNumber} отправлена. Менеджер перезвонит в течение 30 минут.`;
    }
    showOrderCart();
  });

  showOrderCart();
}
