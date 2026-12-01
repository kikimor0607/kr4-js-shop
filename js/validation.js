// Валидация форм заявки и обратной связи.
// Ошибки выводятся под полями (textContent), alert() не используется.

const NAME_PATTERN = /^[A-Za-zА-Яа-яЁё\s-]{2,40}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getTodayString() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

// Возвращает текст ошибки или пустую строку, если поле заполнено верно.
function validateField(field) {
  const value = field.type === 'checkbox' ? field.checked : field.value.trim();

  if (field.type === 'checkbox') {
    return field.required && !value ? 'Нужно согласие на обработку данных.' : '';
  }

  if (field.required && value === '') {
    return field.tagName === 'SELECT' ? 'Выберите вариант из списка.' : 'Заполните это поле.';
  }

  if (value === '') {
    return '';
  }

  if (field.name === 'name' && !NAME_PATTERN.test(value)) {
    return 'Имя: от 2 букв, без цифр.';
  }

  if (field.type === 'email' && !EMAIL_PATTERN.test(value)) {
    return 'Введите e-mail в формате name@example.com.';
  }

  if (field.type === 'tel') {
    const digits = value.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 11) {
      return 'Введите номер из 10-11 цифр, например +7 999 123-45-67.';
    }
  }

  if (field.type === 'date' && value < getTodayString()) {
    return 'Дата доставки не может быть в прошлом.';
  }

  return '';
}

function getErrorElement(field) {
  const id = `${field.id}-error`;
  let error = document.getElementById(id);

  if (!error) {
    error = document.createElement('p');
    error.id = id;
    error.className = 'order-form__error';
    // ошибка встаёт в конец блока поля, под подсказкой
    field.closest('.order-form__field').append(error);
  }
  return error;
}

function showError(field, message) {
  const error = getErrorElement(field);
  error.textContent = message;
  field.setAttribute('aria-invalid', 'true');

  const describedBy = (field.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
  if (!describedBy.includes(error.id)) {
    field.setAttribute('aria-describedby', [...describedBy, error.id].join(' '));
  }
}

function clearError(field) {
  const error = document.getElementById(`${field.id}-error`);
  if (error) {
    error.textContent = '';
  }
  field.removeAttribute('aria-invalid');
}

function checkField(field) {
  const message = validateField(field);
  if (message) {
    showError(field, message);
  } else {
    clearError(field);
  }
  return message === '';
}

document.querySelectorAll('.order-form').forEach((form) => {
  const fields = Array.from(form.querySelectorAll('input:not([type="hidden"]):not([type="radio"]), select, textarea'))
    .filter((field) => field.id && field.closest('.order-form__field'));
  const successMessage = form.querySelector('.order-form__success');

  // нельзя выбрать дату в прошлом
  form.querySelectorAll('input[type="date"]').forEach((input) => {
    input.min = getTodayString();
  });

  // поле проверяется, когда пользователь из него ушёл
  fields.forEach((field) => {
    field.addEventListener('blur', () => {
      if (field.value.trim() !== '' || field.type === 'checkbox') {
        checkField(field);
      }
    });
  });

  // при вводе убираем ошибку и старое сообщение об успехе
  form.addEventListener('input', (event) => {
    if (event.target.getAttribute('aria-invalid') === 'true') {
      checkField(event.target);
    }
    if (successMessage) {
      successMessage.hidden = true;
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault(); // backend пока нет

    const results = fields.map(checkField);
    const firstInvalid = fields[results.indexOf(false)];

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    form.dispatchEvent(new CustomEvent('form:valid'));
    form.reset();
    if (successMessage) {
      successMessage.hidden = false;
    }
  });

  form.addEventListener('reset', () => {
    fields.forEach(clearError);
  });
});
