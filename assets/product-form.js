class ProductForm extends HTMLElement {
  constructor() {
    super();
    this.form = this.querySelector('form');
    if (!this.form) return;
    this.submitButton = this.form.querySelector('[type="submit"]');
    this.form.addEventListener('submit', this.onSubmitHandler.bind(this));
  }

  async onSubmitHandler(evt) {
    evt.preventDefault();
    if (this.submitButton.getAttribute('aria-disabled') === 'true') return;

    const originalText = this.submitButton.textContent;
    const originalVariantId = this.form.querySelector('input[name="id"]')?.value;
    this.submitButton.setAttribute('aria-disabled', 'true');
    this.submitButton.textContent = 'Adding...';
    const formData = new FormData(this.form);
    let added = false;

    try {
      const response = await fetch(window.theme.routes.cart_add_url + '.js', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const errorEl = this.querySelector('[data-product-form-error]');
        if (errorEl) {
          errorEl.textContent = data.description || window.theme.cartStrings.error;
          errorEl.hidden = false;
        }
        return;
      }

      added = true;
      // Show temporary "Added to your bag" confirmation directly inside the button
      this.submitButton.textContent = 'Added to your bag';
      setTimeout(() => {
        const currentVariantId = this.form.querySelector('input[name="id"]')?.value;
        if (currentVariantId === originalVariantId && this.submitButton.textContent === 'Added to your bag') {
          this.submitButton.textContent = originalText;
        }
      }, 2500);

      const toast = document.getElementById('CartToast');
      const drawer = document.querySelector('cart-drawer');
      if (drawer) {
        await drawer.refresh();
        drawer.open(false);
      } else if (toast) {
        toast.hidden = false;
        setTimeout(() => (toast.hidden = true), 3000);
      } else {
        window.location = window.theme.routes.cart_url;
      }
    } catch (err) {
      const errorEl = this.querySelector('[data-product-form-error]');
      if (errorEl) {
        errorEl.textContent = window.theme?.cartStrings?.error || 'There was an error while updating your bag.';
        errorEl.hidden = false;
      }
    } finally {
      if (!added) {
        this.submitButton.textContent = originalText;
      }
      this.submitButton.removeAttribute('aria-disabled');
    }
  }
}
if (!customElements.get('product-form')) {
  customElements.define('product-form', ProductForm);
}
