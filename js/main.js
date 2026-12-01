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
  return `${item.title}: ${formatPrice(finalPrice)} со скидкой ${item.discountPercent}%. Статус: ${getProductStatus(item)}.`;
}

// Вывод на страницу только через textContent: так текст не превращается в HTML.
const jsMessage = document.querySelector('.js-message');
const productOutput = document.querySelector('.product-output');

if (jsMessage) {
  jsMessage.textContent = 'JavaScript подключён.';
}

if (productOutput) {
  productOutput.textContent = createProductSummary(product);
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
