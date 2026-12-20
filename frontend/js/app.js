(function () {
  'use strict';

  const API = window.SHOPEASE_API || '/api';
  const CART_KEY = 'shopease.cartId';
  const USER_KEY = 'shopease.user';

  const money = (cents) => '$' + (cents / 100).toFixed(2);

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  // RFC 4122 v4 UUID; crypto.randomUUID is missing on plain http pages
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  function getCartId() {
    let id = localStorage.getItem(CART_KEY);
    if (!id) {
      id = uuid();
      localStorage.setItem(CART_KEY, id);
    }
    return id;
  }

  async function api(path, options = {}) {
    const res = await fetch(API + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
      throw new Error(msg || 'Request failed');
    }
    return body;
  }

  function flash(text, type = 'success') {
    const el = document.getElementById('flash');
    if (el) el.innerHTML = `<div class="alert alert-${type}">${esc(text)}</div>`;
  }

  function setBadge(count) {
    document.querySelectorAll('.cart-count').forEach((el) => { el.textContent = count; });
  }

  async function refreshBadge() {
    try {
      const cart = await api(`/cart/${getCartId()}`);
      setBadge(cart.count);
    } catch (_) {
      /* badge stays at its default if the API is down */
    }
  }

  // ---------- Home page: product listing and add-to-cart ----------
  function productCard(p) {
    const soldOut = p.stock <= 0;
    return `
      <div class="col-md-4">
        <div class="card h-100">
          <div class="${esc(p.accent)} text-white d-flex align-items-center justify-content-center" style="height:180px;">${esc(p.name)}</div>
          <div class="card-body">
            <h5 class="card-title">${esc(p.name)}</h5>
            <p class="card-text">${money(p.priceCents)}</p>
            <button class="btn btn-primary" data-add="${esc(p.id)}" ${soldOut ? 'disabled' : ''}>
              ${soldOut ? 'Sold out' : 'Add to Cart'}
            </button>
          </div>
        </div>
      </div>`;
  }

  async function initIndex() {
    const grid = document.getElementById('product-grid');
    const params = new URLSearchParams(location.search);
    if (params.get('order')) {
      flash(`Thanks! Your order ${params.get('order').slice(0, 8)} has been placed.`);
    }

    try {
      const products = await api('/products');
      grid.innerHTML = products.map(productCard).join('');
    } catch (err) {
      grid.innerHTML = `<div class="col-12"><div class="alert alert-danger">Could not load products: ${esc(err.message)}</div></div>`;
    }

    grid.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-add]');
      if (!btn) return;
      btn.disabled = true;
      try {
        const cart = await api(`/cart/${getCartId()}/items`, {
          method: 'POST',
          body: JSON.stringify({ productId: btn.dataset.add, quantity: 1 }),
        });
        setBadge(cart.count);
        flash('Added to your cart.');
      } catch (err) {
        flash(err.message, 'danger');
      } finally {
        btn.disabled = false;
      }
    });
  }

  // ---------- Cart page ----------
  async function initCart() {
    const cartId = getCartId();
    const body = document.getElementById('cart-body');
    const total = document.getElementById('cart-total');
    const checkoutBtn = document.getElementById('checkout-btn');

    async function render() {
      const cart = await api(`/cart/${cartId}`);
      setBadge(cart.count);

      if (cart.items.length === 0) {
        body.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Your cart is empty.</td></tr>';
        total.textContent = 'Total: ' + money(0);
        checkoutBtn.classList.add('disabled');
        return;
      }

      checkoutBtn.classList.remove('disabled');
      body.innerHTML = cart.items.map((i) => `
        <tr>
          <td>${esc(i.name)}</td>
          <td>${money(i.priceCents)}</td>
          <td>
            <input type="number" min="1" max="20" value="${i.quantity}"
                   class="form-control form-control-sm" style="width:70px"
                   data-qty="${esc(i.productId)}">
          </td>
          <td>${money(i.subtotalCents)}</td>
          <td><button class="btn btn-sm btn-outline-danger" data-remove="${esc(i.productId)}">Remove</button></td>
        </tr>`).join('');
      total.textContent = 'Total: ' + money(cart.totalCents);
    }

    body.addEventListener('change', async (e) => {
      const input = e.target.closest('[data-qty]');
      if (!input) return;
      try {
        await api(`/cart/${cartId}/items/${input.dataset.qty}`, {
          method: 'PATCH',
          body: JSON.stringify({ quantity: Number(input.value) }),
        });
        await render();
      } catch (err) {
        flash(err.message, 'danger');
        await render();
      }
    });

    body.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-remove]');
      if (!btn) return;
      try {
        await api(`/cart/${cartId}/items/${btn.dataset.remove}`, { method: 'DELETE' });
        await render();
      } catch (err) {
        flash(err.message, 'danger');
      }
    });

    try {
      await render();
    } catch (err) {
      flash(err.message, 'danger');
    }
  }

  // ---------- Checkout page ----------
  async function initCheckout() {
    const list = document.getElementById('summary-items');
    const totalEl = document.getElementById('summary-total');
    const form = document.getElementById('checkout-form');
    const submit = form.querySelector('button[type="submit"]');

    try {
      const cart = await api(`/cart/${getCartId()}`);
      if (cart.items.length === 0) {
        flash('Your cart is empty. Add some products first.', 'warning');
        submit.disabled = true;
      }
      list.innerHTML = cart.items.map((i) => `
        <li class="list-group-item d-flex justify-content-between">
          <span>${esc(i.name)} &times; ${i.quantity}</span>
          <span>${money(i.subtotalCents)}</span>
        </li>`).join('');
      totalEl.textContent = money(cart.totalCents);
    } catch (err) {
      flash(err.message, 'danger');
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      // Only shipping details are sent. Card fields are not transmitted to this API.
      const payload = {
        cartId: getCartId(),
        fullName: data.fullName,
        address: data.address,
        city: data.city,
        postalCode: data.postalCode,
      };
      submit.disabled = true;
      try {
        const order = await api('/orders', { method: 'POST', body: JSON.stringify(payload) });
        setBadge(0);
        location.href = `index.html?order=${order.id}`;
      } catch (err) {
        flash(err.message, 'danger');
        submit.disabled = false;
      }
    });
  }

  // ---------- Login and sign-up pages ----------
  function initAuth(kind) {
    const form = document.getElementById(`${kind}-form`);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      if (kind === 'signup' && data.password !== data.confirmPassword) {
        flash('Passwords do not match.', 'danger');
        return;
      }
      const payload = kind === 'signup'
        ? { name: data.name, email: data.email, password: data.password }
        : { email: data.email, password: data.password };
      try {
        const user = await api(`/auth/${kind}`, { method: 'POST', body: JSON.stringify(payload) });
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        flash(kind === 'signup' ? `Welcome, ${user.name}!` : `Welcome back, ${user.name}!`);
        setTimeout(() => { location.href = 'index.html'; }, 900);
      } catch (err) {
        flash(err.message, 'danger');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshBadge();
    const pages = {
      index: initIndex,
      cart: initCart,
      checkout: initCheckout,
      login: () => initAuth('login'),
      signup: () => initAuth('signup'),
    };
    const init = pages[document.body.dataset.page];
    if (init) init();
  });
})();
