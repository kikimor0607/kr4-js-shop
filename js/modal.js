// Модальное окно быстрой заявки на <dialog>.

const orderDialog = document.getElementById('order-dialog');

if (orderDialog) {
  const selectedProductInput = document.getElementById('selected-product');
  const selectedProductLabel = document.getElementById('selected-product-label');
  const dialogSuccess = orderDialog.querySelector('.order-form__success');

  // Любая кнопка с data-product открывает окно и подставляет товар.
  document.querySelectorAll('[data-product]').forEach((button) => {
    button.addEventListener('click', () => {
      const productName = button.dataset.product;
      selectedProductInput.value = productName;
      selectedProductLabel.textContent = productName;
      dialogSuccess.hidden = true;
      orderDialog.showModal();
    });
  });

  // Кнопки «×» и «Отмена».
  orderDialog.querySelectorAll('[data-dialog-close]').forEach((button) => {
    button.addEventListener('click', () => orderDialog.close());
  });

  // Закрытие по клику на затемнённый фон.
  orderDialog.addEventListener('click', (event) => {
    if (event.target === orderDialog) {
      orderDialog.close();
    }
  });
}
