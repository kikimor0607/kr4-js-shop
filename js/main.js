// Общая логика для всех страниц: всплывающее уведомление
// и кнопки, которые раскрывают меню и фильтры на телефоне.

// ---------- Уведомление внизу экрана ----------
// Создаётся один раз; role="status" - скринридер прочитает текст.
let noticeTimer;

function showNotice(text) {
  let notice = document.querySelector('.notice-toast');
  if (!notice) {
    notice = document.createElement('p');
    notice.className = 'notice-toast';
    notice.setAttribute('role', 'status');
    document.body.append(notice);
  }
  notice.textContent = text;
  notice.classList.add('notice-toast--visible');

  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.classList.remove('notice-toast--visible'), 2500);
}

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
