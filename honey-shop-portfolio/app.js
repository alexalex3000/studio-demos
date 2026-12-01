(() => {
  const { CATEGORIES, PRODUCTS } = globalThis.HONEY_DATA;
  const CART_STORAGE_KEY = 'honey_shop_cart_v1';

  const state = {
    category: 'all',
    sort: 'default',
    selectedVariants: Object.fromEntries(PRODUCTS.map((p) => [p.id, 0])),
    cart: loadCart(),
    lastOrder: null,
  };

  const els = {
    categoryFilters: document.getElementById('category-filters'),
    sortSelect: document.getElementById('sort-select'),
    productsGrid: document.getElementById('products-grid'),
    openCartBtn: document.getElementById('open-cart-btn'),
    closeCartBtn: document.getElementById('close-cart-btn'),
    cartBadge: document.getElementById('cart-count-badge'),
    cartBackdrop: document.getElementById('cart-drawer-backdrop'),
    cartItemsContainer: document.getElementById('cart-items-container'),
    cartCheckoutBox: document.getElementById('cart-checkout-box'),
    cartTotalPrice: document.getElementById('cart-total-price'),
    checkoutForm: document.getElementById('checkout-form'),
    orderName: document.getElementById('order-name'),
    orderPhone: document.getElementById('order-phone'),
    orderDelivery: document.getElementById('order-delivery'),
    contactForm: document.getElementById('contact-form'),
    contactName: document.getElementById('contact-name'),
    contactPhone: document.getElementById('contact-phone'),
    contactMsg: document.getElementById('contact-msg'),
    contactStatus: document.getElementById('contact-status'),
    toast: document.getElementById('toast'),
  };

  let toastTimer = null;

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // ignore storage errors
    }
  }

  function showToast(text) {
    els.toast.textContent = text;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function formatPrice(val) {
    return `${Number(val).toLocaleString('ru-RU')} BYN`;
  }

  function getFilteredProducts() {
    let list = PRODUCTS.filter((p) => state.category === 'all' || p.category === state.category);
    if (state.sort === 'price-asc') {
      list = [...list].sort(
        (a, b) => a.variants[state.selectedVariants[a.id]].price - b.variants[state.selectedVariants[b.id]].price
      );
    } else if (state.sort === 'price-desc') {
      list = [...list].sort(
        (a, b) => b.variants[state.selectedVariants[b.id]].price - a.variants[state.selectedVariants[a.id]].price
      );
    }
    return list;
  }

  function renderCategoryFilters() {
    els.categoryFilters.innerHTML = '';
    for (const cat of CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `filter-pill${state.category === cat.id ? ' active' : ''}`;
      btn.textContent = cat.label;
      btn.addEventListener('click', () => {
        state.category = cat.id;
        renderCategoryFilters();
        renderProducts();
      });
      els.categoryFilters.appendChild(btn);
    }
  }

  function addToCart(productId) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    const vIdx = state.selectedVariants[productId] || 0;
    const variant = product.variants[vIdx];

    state.lastOrder = null;
    const existing = state.cart.find(
      (item) => item.productId === productId && item.weight === variant.weight
    );
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        productId,
        name: product.name,
        weight: variant.weight,
        price: variant.price,
        image: product.image,
        qty: 1,
      });
    }
    saveCart();
    renderCart();
    showToast(`Добавлено: ${product.name} (${variant.weight})`);
  }

  function renderProducts() {
    const list = getFilteredProducts();
    els.productsGrid.innerHTML = '';

    for (const product of list) {
      const vIdx = state.selectedVariants[product.id] || 0;
      const activeVariant = product.variants[vIdx];

      const card = document.createElement('article');
      card.className = 'product-card';

      const variantsHtml = product.variants
        .map(
          (v, idx) =>
            `<button type="button" class="variant-btn${idx === vIdx ? ' active' : ''}" data-variant-idx="${idx}">${escapeHtml(v.weight)}</button>`
        )
        .join('');

      card.innerHTML = `
        <div class="product-media">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" />
          <span class="product-badge">${escapeHtml(product.badge)}</span>
        </div>
        <div class="product-body">
          <span class="product-harvest">${escapeHtml(product.harvest)}</span>
          <h3 class="product-title">${escapeHtml(product.name)}</h3>
          <p class="product-desc">${escapeHtml(product.description)}</p>
          <div class="variant-row">${variantsHtml}</div>
          <div class="product-footer">
            <span class="product-price">${formatPrice(activeVariant.price)}</span>
            <button type="button" class="add-cart-btn">+ В корзину</button>
          </div>
        </div>
      `;

      card.querySelectorAll('.variant-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.selectedVariants[product.id] = Number(btn.dataset.variantIdx);
          renderProducts();
        });
      });

      card.querySelector('.add-cart-btn').addEventListener('click', () => addToCart(product.id));
      els.productsGrid.appendChild(card);
    }
  }

  function renderCart() {
    const totalItems = state.cart.reduce((acc, i) => acc + i.qty, 0);
    const totalSum = state.cart.reduce((acc, i) => acc + i.price * i.qty, 0);
    els.cartBadge.textContent = String(totalItems);
    els.cartTotalPrice.textContent = formatPrice(totalSum);

    if (state.lastOrder) {
      els.cartItemsContainer.innerHTML = `
        <div class="order-success-box">
          <h4>Заказ №${escapeHtml(state.lastOrder.id)} принят!</h4>
          <p><strong>${escapeHtml(state.lastOrder.name)}</strong>, спасибо за заказ на сумму <strong>${formatPrice(state.lastOrder.total)}</strong>.</p>
          <p style="margin-top:8px;">Николай или Пётр свяжутся с вами по номеру ${escapeHtml(state.lastOrder.phone)} для подтверждения (${escapeHtml(state.lastOrder.deliveryLabel)}).</p>
          <p style="margin-top:8px;opacity:0.8;"><em>Демо-режим портфолио: заказ сохранён локально. В реальном проекте отсюда отправляется уведомление в Telegram/CRM.</em></p>
        </div>
      `;
      els.cartCheckoutBox.style.display = 'none';
      return;
    }

    if (state.cart.length === 0) {
      els.cartItemsContainer.innerHTML = `
        <div class="cart-empty">
          <p>Корзина пока пуста.</p>
          <p>Добавьте понравившийся мёд из каталога.</p>
        </div>
      `;
      els.cartCheckoutBox.style.display = 'none';
      return;
    }

    els.cartCheckoutBox.style.display = 'block';
    els.cartItemsContainer.innerHTML = '';

    state.cart.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <img class="cart-thumb" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
        <div>
          <div class="cart-item-title">${escapeHtml(item.name)}</div>
          <div class="cart-item-meta">${escapeHtml(item.weight)} · ${formatPrice(item.price)}</div>
          <div class="qty-controls">
            <button type="button" class="qty-btn" data-act="dec" aria-label="Уменьшить">−</button>
            <span class="qty-val">${item.qty}</span>
            <button type="button" class="qty-btn" data-act="inc" aria-label="Увеличить">+</button>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-weight:800;font-size:14px;">${formatPrice(item.price * item.qty)}</div>
          <button type="button" class="remove-btn" title="Удалить" aria-label="Удалить">🗑</button>
        </div>
      `;

      row.querySelector('[data-act="dec"]').addEventListener('click', () => {
        if (item.qty > 1) item.qty -= 1;
        else state.cart.splice(index, 1);
        saveCart();
        renderCart();
      });

      row.querySelector('[data-act="inc"]').addEventListener('click', () => {
        item.qty += 1;
        saveCart();
        renderCart();
      });

      row.querySelector('.remove-btn').addEventListener('click', () => {
        state.cart.splice(index, 1);
        saveCart();
        renderCart();
      });

      els.cartItemsContainer.appendChild(row);
    });
  }

  function openCart() {
    els.cartBackdrop.classList.remove('hidden');
  }

  function closeCart() {
    els.cartBackdrop.classList.add('hidden');
  }

  els.openCartBtn.addEventListener('click', openCart);
  els.closeCartBtn.addEventListener('click', closeCart);
  els.cartBackdrop.addEventListener('click', (e) => {
    if (e.target === els.cartBackdrop) closeCart();
  });

  els.sortSelect.addEventListener('change', () => {
    state.sort = els.sortSelect.value;
    renderProducts();
  });

  els.checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.cart.length === 0) return;

    const deliveryLabels = {
      courier: 'Курьером по городу',
      pickup: 'Самовывоз',
      post: 'Почта / Европочта',
    };
    const total = state.cart.reduce((acc, i) => acc + i.price * i.qty, 0);
    state.lastOrder = {
      id: String(Math.floor(1000 + Math.random() * 9000)),
      name: els.orderName.value.trim(),
      phone: els.orderPhone.value.trim(),
      deliveryLabel: deliveryLabels[els.orderDelivery.value] || 'Доставка',
      total,
    };
    state.cart = [];
    saveCart();
    els.checkoutForm.reset();
    renderCart();
  });

  els.contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = els.contactName.value.trim();
    els.contactStatus.textContent = `Спасибо, ${name}! Ваше обращение зафиксировано (демо-форма портфолио).`;
    els.contactForm.reset();
  });

  renderCategoryFilters();
  renderProducts();
  renderCart();
})();
