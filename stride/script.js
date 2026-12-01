/**
 * STRIDE - Professional Sneaker Store & Multi-Page Web App
 * State Management, Routing, Cart/Wishlist, Currency Engine,
 * Quick-View, Order Tracker, and 3D Studio Bridge.
 */

(function () {
  'use strict';

  // State
  const SIZES = [38, 39, 40, 41, 42, 43, 44, 45];
  const CURRENCIES = {
    USD: { symbol: '$', rate: 1.0 },
    EUR: { symbol: '€', rate: 0.92 },
    GBP: { symbol: '£', rate: 0.79 }
  };
  let currentCurrency = 'USD';

  const ld = (key, fallback) => {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      return fallback;
    }
  };
  const sv = (key, val) => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  };

  let cart = ld('stride_cart', []);
  let wish = ld('stride_wish', []);
  let currentCategory = 'All';
  let currentBrand = 'All';
  let currentMaxPrice = 300;
  let currentSort = 'featured';
  let searchQuery = '';
  let activePromo = null; // { code: 'STRIDE10', discount: 0.1 }

  // Helpers
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];

  function money(amountUSD) {
    const cur = CURRENCIES[currentCurrency] || CURRENCIES.USD;
    const val = (amountUSD * cur.rate).toFixed(2);
    return `${cur.symbol}${val}`;
  }

  function stars(rating) {
    const full = Math.round(rating);
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  }

  function toast(msg, icon = '✓') {
    const box = $('#toastBox');
    if (!box) return;
    box.innerHTML = `<span>${icon}</span> <span>${msg}</span>`;
    box.classList.add('active');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => {
      box.classList.remove('active');
    }, 2800);
  }

  /* =========================================================
     1. MULTI-PAGE ROUTER
     ========================================================= */
  const ROUTES = ['home', 'shop', 'studio', 'about', 'contact'];

  function navigateTo(pageId, updateHash = true) {
    if (!ROUTES.includes(pageId)) pageId = 'home';

    // Hide all pages, activate target
    $$('.page-view').forEach(p => p.classList.remove('active'));
    const target = $(`#page-${pageId}`);
    if (target) {
      target.classList.add('active');
    }

    // Update Nav Link Active states
    $$('.nav-link').forEach(link => {
      link.classList.toggle('active', link.dataset.page === pageId);
    });

    if (updateHash && window.location.hash !== `#${pageId}`) {
      window.location.hash = pageId;
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Page-specific initializers
    if (pageId === 'shop') {
      renderShopGrid();
    } else if (pageId === 'studio') {
      // Lazy init 3D studio if not already
      if (window.Stride3D && !window.Stride3D.getStudio()) {
        setTimeout(() => {
          window.Stride3D.initStudio3D('studio3dCanvas', 'studio3dWrap');
        }, 150);
      }
    }
  }

  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '');
    navigateTo(hash, false);
  });

  /* =========================================================
     2. PRODUCT RENDERING & FILTERS
     ========================================================= */
  function getFilteredProducts() {
    if (typeof P === 'undefined') return [];
    return P.filter(p => {
      // Category filter
      let matchCat = true;
      if (currentCategory === 'Sale') matchCat = !!p.o;
      else if (currentCategory === 'Wishlist') matchCat = wish.includes(p.id);
      else if (currentCategory !== 'All') matchCat = (p.c === currentCategory);

      // Brand filter
      let matchBrand = (currentBrand === 'All') || (p.b.toLowerCase().includes(currentBrand.toLowerCase()));

      // Price filter
      let matchPrice = p.p <= currentMaxPrice;

      // Search query
      let matchSearch = true;
      if (searchQuery) {
        const text = `${p.n} ${p.b} ${p.c} ${p.d}`.toLowerCase();
        matchSearch = text.includes(searchQuery.toLowerCase());
      }

      return matchCat && matchBrand && matchPrice && matchSearch;
    }).sort((a, b) => {
      if (currentSort === 'pa') return a.p - b.p;
      if (currentSort === 'pd') return b.p - a.p;
      if (currentSort === 'r') return b.r - a.r;
      if (currentSort === 'new') return (b.nw || 0) - (a.nw || 0);
      return a.id - b.id;
    });
  }

  function getProductImg(p) {
    if (!p) return '';
    if (p.img) return p.img;
    if (typeof IMG !== 'undefined' && IMG[p.i] !== undefined) return IMG[p.i];
    return '';
  }

  function productCardHTML(p) {
    const isWished = wish.includes(p.id);
    const imgUrl = getProductImg(p);
    const discount = p.o ? Math.round(100 - (p.p / p.o) * 100) : 0;

    return `
      <div class="shoe-card" data-id="${p.id}">
        <div class="card-media">
          ${discount > 0 ? `<span class="card-badge">-${discount}%</span>` : ''}
          ${p.nw && !discount ? `<span class="card-badge new">NEW DROP</span>` : ''}
          <button class="wish-btn ${isWished ? 'active' : ''}" data-wish="${p.id}" title="Add to Wishlist">
            ${isWished ? '♥' : '♡'}
          </button>
          <img src="${imgUrl}" alt="${p.n}" loading="lazy">
          <button class="quick-add-btn" data-quick="${p.id}">+ Quick Add (EU 42)</button>
        </div>
        <div class="card-body">
          <span class="card-brand">${p.b} · ${p.c}</span>
          <h3 class="card-title">${p.n}</h3>
          <div class="card-meta">
            <div class="card-rating">
              ${stars(p.r)} <span>(${p.rv})</span>
            </div>
            <div class="card-price">
              ${money(p.p)} ${p.o ? `<s>${money(p.o)}</s>` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderHomeFeatured() {
    const container = $('#homeFeaturedGrid');
    if (!container || typeof P === 'undefined') return;
    // Featured list with 1906R Silver Mocha in front
    const featured = [P.find(x => x.id === 9) || P[0], P[1], P[2], P[3]].filter(Boolean);
    container.innerHTML = featured.map(productCardHTML).join('');
  }

  function renderShopGrid() {
    const grid = $('#shopGrid');
    const countEl = $('#shopCountLabel');
    if (!grid) return;

    const list = getFilteredProducts();
    if (countEl) countEl.textContent = `Showing ${list.length} sneakers`;

    if (list.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px;">
          <div style="font-size: 48px; margin-bottom: 12px;">👟</div>
          <h3 style="font-size: 20px; font-weight: 800; margin-bottom: 8px;">No sneakers found</h3>
          <p style="color: var(--text-muted); font-size: 14px; margin-bottom: 20px;">Try clearing filters or search for another term.</p>
          <button class="btn btn-secondary" id="resetFiltersBtn">Reset All Filters</button>
        </div>
      `;
      $('#resetFiltersBtn')?.addEventListener('click', () => {
        currentCategory = 'All';
        currentBrand = 'All';
        currentMaxPrice = 300;
        searchQuery = '';
        $('#shopSearchInput').value = '';
        renderCategoryChips();
        renderShopGrid();
      });
      return;
    }

    grid.innerHTML = list.map(productCardHTML).join('');
  }

  function renderCategoryChips() {
    const container = $('#shopChipsWrap');
    if (!container) return;
    const categories = ['All', 'Low Top', 'High Top', 'Running', 'Sale', 'Wishlist'];

    container.innerHTML = categories.map(c => `
      <button class="chip-btn ${currentCategory === c ? 'active' : ''}" data-cat="${c}">
        ${c === 'Wishlist' ? `Wishlist (${wish.length})` : c}
      </button>
    `).join('');
  }

  /* =========================================================
     3. CART & WISHLIST SYSTEM
     ========================================================= */
  function updateBadges() {
    const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
    $$('.cart-count').forEach(el => el.textContent = cartCount);
    $$('.wish-count').forEach(el => el.textContent = wish.length);
  }

  function addToCart(id, size = 42, qty = 1, triggerEl = null, customData = null) {
    if (customData) {
      // Custom 3D shoe
      cart.push({
        id: 'custom-' + Date.now(),
        custom: true,
        name: 'STRIDE 3D Custom Sneaker',
        brand: 'STRIDE Studio',
        price: 159,
        size: size,
        qty: qty,
        colorSummary: `Volt / Obsidian Edition`
      });
    } else {
      const prod = P.find(p => p.id === id);
      if (!prod) return;

      const existing = cart.find(i => i.id === id && i.size === size);
      if (existing) {
        existing.qty += qty;
      } else {
        cart.push({
          id: prod.id,
          size: size,
          qty: qty
        });
      }
    }

    sv('stride_cart', cart);
    updateBadges();
    renderCart();

    if (triggerEl) {
      const img = triggerEl.tagName === 'IMG' ? triggerEl : triggerEl.querySelector('img');
      if (img) flyGhost(img.src, triggerEl);
    }

    toast('Added to your Bag! 👟', '✓');
  }

  function flyGhost(imgSrc, fromElement) {
    if (!fromElement || !imgSrc) return;
    const rect = fromElement.getBoundingClientRect();
    const cartBtn = $('#cartOpenBtn');
    if (!cartBtn) return;
    const cartRect = cartBtn.getBoundingClientRect();

    const ghost = document.createElement('img');
    ghost.src = imgSrc;
    ghost.className = 'flying-ghost';
    ghost.style.left = `${rect.left + rect.width / 2 - 35}px`;
    ghost.style.top = `${rect.top + rect.height / 2 - 35}px`;
    document.body.appendChild(ghost);

    requestAnimationFrame(() => {
      ghost.style.transform = `translate(${cartRect.left - rect.left}px, ${cartRect.top - rect.top}px) scale(0.18)`;
      ghost.style.opacity = '0.2';
    });

    setTimeout(() => ghost.remove(), 850);
  }

  function renderCart() {
    const list = $('#cartItemsList');
    if (!list) return;

    if (cart.length === 0) {
      list.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">🛍️</div>
          <h4 style="font-size: 18px; font-weight: 800; margin-bottom: 6px;">Your Bag is empty</h4>
          <p style="font-size: 13px; margin-bottom: 18px;">Discover our newest high-performance drops.</p>
          <button class="btn btn-primary" onclick="window.StrideApp.closeCart(); window.StrideApp.nav('shop');">
            Explore Collection
          </button>
        </div>
      `;
      $('#cartSubtotal').textContent = money(0);
      $('#cartDiscountRow').style.display = 'none';
      $('#cartTotal').textContent = money(0);
      $('#shipMeterFill').style.width = '0%';
      $('#shipText').textContent = 'Add items over $100 for FREE Express Shipping';
      return;
    }

    let subtotalUSD = 0;

    list.innerHTML = cart.map((item, index) => {
      let title, brand, priceUSD, imgUrl, sizeInfo;

      if (item.custom) {
        title = item.name;
        brand = item.brand;
        priceUSD = item.price;
        imgUrl = (typeof IMG !== 'undefined' && IMG[0]) ? IMG[0] : '';
        sizeInfo = `Custom 3D · Size EU ${item.size}`;
      } else {
        const p = P.find(prod => prod.id === item.id);
        if (!p) return '';
        title = p.n;
        brand = p.b;
        priceUSD = p.p;
        imgUrl = getProductImg(p);
        sizeInfo = `Size EU ${item.size}`;
      }

      const itemTotalUSD = priceUSD * item.qty;
      subtotalUSD += itemTotalUSD;

      return `
        <div class="cart-item-row">
          <div class="cart-item-img">
            <img src="${imgUrl}" alt="${title}">
          </div>
          <div class="cart-item-info">
            <h4>${title}</h4>
            <small>${brand} · ${sizeInfo}</small>
            <div class="cart-item-bottom">
              <div class="qty-control">
                <button data-cart-delta="-1" data-index="${index}">−</button>
                <span>${item.qty}</span>
                <button data-cart-delta="1" data-index="${index}">+</button>
              </div>
              <div class="cart-item-price">${money(itemTotalUSD)}</div>
            </div>
          </div>
          <button class="cart-item-delete" data-cart-delete="${index}" title="Remove item">✕</button>
        </div>
      `;
    }).join('');

    // Calculations
    let discountUSD = 0;
    if (activePromo) {
      discountUSD = subtotalUSD * activePromo.discount;
      $('#cartDiscountRow').style.display = 'flex';
      $('#cartDiscountVal').textContent = `-${money(discountUSD)}`;
    } else {
      $('#cartDiscountRow').style.display = 'none';
    }

    const afterDiscountUSD = subtotalUSD - discountUSD;
    const isFreeShipping = afterDiscountUSD >= 100;
    const shippingUSD = isFreeShipping ? 0 : 12;
    const grandTotalUSD = afterDiscountUSD + shippingUSD;

    $('#cartSubtotal').textContent = money(subtotalUSD);
    $('#cartShipping').textContent = isFreeShipping ? 'FREE' : money(12);
    $('#cartTotal').textContent = money(grandTotalUSD);

    // Free shipping meter
    const percent = Math.min(100, Math.round((afterDiscountUSD / 100) * 100));
    $('#shipMeterFill').style.width = `${percent}%`;
    if (isFreeShipping) {
      $('#shipText').innerHTML = `🎉 You unlocked <b>FREE Express Shipping!</b>`;
    } else {
      const remaining = 100 - afterDiscountUSD;
      $('#shipText').innerHTML = `Add <b>${money(remaining)}</b> more for <b>FREE Express Shipping!</b>`;
    }
  }

  /* =========================================================
     4. QUICK VIEW MODAL
     ========================================================= */
  let activeQuickViewShoe = null;
  let selectedSize = 42;
  let selectedQty = 1;

  function openQuickView(id) {
    const p = P.find(item => item.id === id);
    if (!p) return;
    activeQuickViewShoe = p;
    selectedSize = 42;
    selectedQty = 1;

    const modal = $('#quickViewModal');
    const imgUrl = (typeof IMG !== 'undefined' && IMG[p.i]) ? IMG[p.i] : '';

    $('#qvImg').src = imgUrl;
    $('#qvTitle').textContent = p.n;
    $('#qvBrand').textContent = `${p.b} · ${p.c}`;
    $('#qvPrice').innerHTML = `${money(p.p)} ${p.o ? `<s>${money(p.o)}</s>` : ''}`;
    $('#qvRating').innerHTML = `${stars(p.r)} <span>${p.r} (${p.rv} customer reviews)</span>`;
    $('#qvDesc').textContent = p.d;
    $('#qvQtyVal').textContent = selectedQty;

    // Sizes
    const sizesWrap = $('#qvSizesWrap');
    sizesWrap.innerHTML = SIZES.map(s => `
      <button class="size-pill ${s === selectedSize ? 'active' : ''}" data-sz="${s}">EU ${s}</button>
    `).join('');

    // Urgency text
    const viewers = Math.floor(Math.random() * 15 + 8);
    $('#qvUrgency').innerHTML = `🔥 Only <b>${p.st || 4} pairs</b> left in stock · 👀 <b>${viewers} people</b> viewing right now`;

    modal.classList.add('active');
  }

  function closeModals() {
    $$('.modal-overlay').forEach(m => m.classList.remove('active'));
    $('#cartDrawerOverlay')?.classList.remove('active');
  }

  /* =========================================================
     5. CHECKOUT FLOW & CONFETTI
     ========================================================= */
  function openCheckout() {
    if (cart.length === 0) {
      toast('Your cart is empty!', '⚠️');
      return;
    }
    $('#cartDrawerOverlay').classList.remove('active');

    let subtotalUSD = 0;
    cart.forEach(item => {
      const p = item.custom ? { p: 159 } : P.find(x => x.id === item.id);
      if (p) subtotalUSD += p.p * item.qty;
    });

    const discountUSD = activePromo ? subtotalUSD * activePromo.discount : 0;
    const finalUSD = subtotalUSD - discountUSD + (subtotalUSD >= 100 ? 0 : 12);

    $('#checkoutTotalBadge').textContent = `Total: ${money(finalUSD)}`;
    $('#checkoutStepForm').style.display = 'flex';
    $('#checkoutSuccessCard').style.display = 'none';
    $('#checkoutModal').classList.add('active');
  }

  function triggerConfetti() {
    const canvas = $('#confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.style.display = 'block';

    const particles = Array.from({ length: 140 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.4,
      vx: (Math.random() - 0.5) * 6,
      vy: Math.random() * 5 + 3,
      size: Math.random() * 8 + 4,
      color: `hsl(${Math.random() * 360}, 85%, 60%)`,
      rot: Math.random() * 6,
      rotSpeed: Math.random() * 0.15 - 0.075
    }));

    let frame = 0;
    function render() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.rotSpeed;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        ctx.restore();
      });

      if (++frame < 200) {
        requestAnimationFrame(render);
      } else {
        canvas.style.display = 'none';
      }
    }
    render();
  }

  /* =========================================================
     6. LIVE ORDER TRACKER
     ========================================================= */
  function trackOrder(orderId) {
    const input = $('#orderTrackInput');
    const targetId = orderId || (input ? input.value.trim().toUpperCase() : '');
    if (!targetId) {
      toast('Please enter an Order ID', '⚠️');
      return;
    }

    const steps = $$('.tracking-step');
    steps.forEach(s => s.className = 'tracking-step');

    // Simulate realistic checkpoint based on hash or default
    steps[0].classList.add('done');
    steps[1].classList.add('done');
    steps[2].classList.add('done');
    steps[3].classList.add('current');

    $('#trackStatusText').innerHTML = `Order <b>#${targetId}</b> is <b>Out for Delivery</b>. Carrier: DHL Express (Tracking #STR-9482103). Estimated Delivery: <b>Today by 6:00 PM</b>.`;
    toast(`Tracking data loaded for #${targetId}`, '📦');
  }

  /* =========================================================
     7. EVENT LISTENERS
     ========================================================= */
  function bindEvents() {
    // Mobile Menu Toggle
    $('#mobileMenuToggle')?.addEventListener('click', () => {
      const navLinks = $('.nav-links');
      if (navLinks) {
        const isShown = navLinks.style.display === 'flex';
        navLinks.style.display = isShown ? 'none' : 'flex';
        navLinks.style.flexDirection = 'column';
        navLinks.style.position = 'absolute';
        navLinks.style.top = '72px';
        navLinks.style.left = '0';
        navLinks.style.right = '0';
        navLinks.style.background = 'rgba(19, 20, 26, 0.98)';
        navLinks.style.padding = '24px';
        navLinks.style.borderBottom = '1px solid var(--line)';
        navLinks.style.boxShadow = '0 10px 30px rgba(0,0,0,0.5)';
      }
    });

    // Navigation routing
    document.addEventListener('click', e => {
      const link = e.target.closest('[data-page]');
      if (link) {
        e.preventDefault();
        navigateTo(link.dataset.page);
        if (window.innerWidth <= 820) {
          const navLinks = $('.nav-links');
          if (navLinks) navLinks.style.display = 'none';
        }
        return;
      }

      // Wishlist toggle
      const wishBtn = e.target.closest('[data-wish]');
      if (wishBtn) {
        e.stopPropagation();
        const id = +wishBtn.dataset.wish;
        const exists = wish.includes(id);
        if (exists) {
          wish = wish.filter(x => x !== id);
          toast('Removed from Wishlist', '♡');
        } else {
          wish.push(id);
          toast('Saved to your Wishlist ♥', '♥');
        }
        sv('stride_wish', wish);
        updateBadges();
        renderCategoryChips();
        renderShopGrid();
        renderHomeFeatured();
        return;
      }

      // Quick add button
      const quickBtn = e.target.closest('[data-quick]');
      if (quickBtn) {
        e.stopPropagation();
        const id = +quickBtn.dataset.quick;
        addToCart(id, 42, 1, quickBtn.closest('.shoe-card'));
        return;
      }

      // Click card to open quick view
      const card = e.target.closest('.shoe-card');
      if (card && !e.target.closest('.wish-btn') && !e.target.closest('.quick-add-btn')) {
        openQuickView(+card.dataset.id);
        return;
      }

      // Category filter chips
      const chip = e.target.closest('[data-cat]');
      if (chip) {
        currentCategory = chip.dataset.cat;
        renderCategoryChips();
        renderShopGrid();
        return;
      }

      // Cart line item delta (+ / -)
      const deltaBtn = e.target.closest('[data-cart-delta]');
      if (deltaBtn) {
        const idx = +deltaBtn.dataset.index;
        const delta = +deltaBtn.dataset.cartDelta;
        if (cart[idx]) {
          cart[idx].qty += delta;
          if (cart[idx].qty <= 0) {
            cart.splice(idx, 1);
          }
          sv('stride_cart', cart);
          updateBadges();
          renderCart();
        }
        return;
      }

      // Cart item delete
      const delBtn = e.target.closest('[data-cart-delete]');
      if (delBtn) {
        const idx = +delBtn.dataset.cartDelete;
        cart.splice(idx, 1);
        sv('stride_cart', cart);
        updateBadges();
        renderCart();
        return;
      }

      // Modal close triggers
      if (e.target.closest('.modal-close') || e.target.closest('.drawer-close-btn') || e.target.classList.contains('modal-overlay')) {
        closeModals();
        return;
      }
    });

    // Header Search Inputs
    const searchInputs = ['#globalSearchInput', '#shopSearchInput'];
    searchInputs.forEach(sel => {
      const el = $(sel);
      if (!el) return;
      el.addEventListener('input', () => {
        searchQuery = el.value.trim();
        if (window.location.hash !== '#shop') {
          navigateTo('shop');
        }
        renderShopGrid();
      });
    });

    // Cart Drawer Toggle
    $('#cartOpenBtn')?.addEventListener('click', () => {
      renderCart();
      $('#cartDrawerOverlay').classList.add('active');
    });

    $('#cartCloseBtn')?.addEventListener('click', () => {
      $('#cartDrawerOverlay').classList.remove('active');
    });

    $('#cartDrawerOverlay')?.addEventListener('click', e => {
      if (e.target.id === 'cartDrawerOverlay') {
        $('#cartDrawerOverlay').classList.remove('active');
      }
    });

    // Wishlist Nav Click -> navigate to shop wishlist
    $('#wishOpenBtn')?.addEventListener('click', () => {
      currentCategory = 'Wishlist';
      navigateTo('shop');
      renderCategoryChips();
      renderShopGrid();
    });

    // Promo Code Application
    $('#cartApplyPromoBtn')?.addEventListener('click', () => {
      const code = ($('#cartPromoInput')?.value || '').trim().toUpperCase();
      if (code === 'STRIDE10') {
        activePromo = { code: 'STRIDE10', discount: 0.1 };
        toast('Promo applied: 10% OFF! 🎉', '✓');
        renderCart();
      } else if (code === 'VIP20') {
        activePromo = { code: 'VIP20', discount: 0.2 };
        toast('VIP Promo applied: 20% OFF! 🔥', '✓');
        renderCart();
      } else {
        toast('Invalid promo code. Try STRIDE10', '⚠️');
      }
    });

    // Checkout Modal Open
    $('#cartCheckoutBtn')?.addEventListener('click', openCheckout);

    // Checkout Form Submit
    $('#checkoutForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const orderId = 'ST' + Math.floor(100000 + Math.random() * 900000);
      cart = [];
      activePromo = null;
      sv('stride_cart', cart);
      updateBadges();

      $('#checkoutStepForm').style.display = 'none';
      const successCard = $('#checkoutSuccessCard');
      successCard.innerHTML = `
        <div class="order-success-card">
          <div class="success-check-icon">✓</div>
          <h2 style="font-family: var(--font-display); font-size: 28px; font-weight: 800; margin-bottom: 8px;">Order Confirmed!</h2>
          <p style="color: var(--text-muted); font-size: 14px; margin-bottom: 24px;">
            Thank you for shopping with STRIDE.<br>Your order reference is <b>#${orderId}</b>.
          </p>
          <div style="background: var(--bg-soft); border: 1px solid var(--line); border-radius: var(--radius-md); padding: 18px; margin-bottom: 24px; text-align: left; font-size: 13px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
              <span style="color: var(--text-muted);">Estimated Delivery:</span>
              <b>2 - 4 Business Days</b>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--text-muted);">Courier:</span>
              <b>DHL Express Tracked</b>
            </div>
          </div>
          <div style="display: flex; gap: 12px; justify-content: center;">
            <button class="btn btn-primary" onclick="window.StrideApp.trackSpecific('${orderId}')">Track This Order</button>
            <button class="btn btn-secondary" onclick="window.StrideApp.closeModals(); window.StrideApp.nav('shop');">Continue Shopping</button>
          </div>
        </div>
      `;
      successCard.style.display = 'block';

      triggerConfetti();
    });

    // Quick View Size Selection
    $('#qvSizesWrap')?.addEventListener('click', e => {
      const btn = e.target.closest('[data-sz]');
      if (!btn) return;
      selectedSize = +btn.dataset.sz;
      $$('#qvSizesWrap .size-pill').forEach(b => b.classList.toggle('active', +b.dataset.sz === selectedSize));
    });

    // Quick View Qty Stepper
    $('#qvQtyMinus')?.addEventListener('click', () => {
      selectedQty = Math.max(1, selectedQty - 1);
      $('#qvQtyVal').textContent = selectedQty;
    });

    $('#qvQtyPlus')?.addEventListener('click', () => {
      selectedQty += 1;
      $('#qvQtyVal').textContent = selectedQty;
    });

    // Quick View Add to Bag
    $('#qvAddBtn')?.addEventListener('click', () => {
      if (!activeQuickViewShoe) return;
      addToCart(activeQuickViewShoe.id, selectedSize, selectedQty, $('#qvImg'));
      closeModals();
      setTimeout(() => $('#cartDrawerOverlay').classList.add('active'), 500);
    });

    // Quick View Image Zoom Lens
    const qvMedia = $('#qvMediaWrap');
    const qvImg = $('#qvImg');
    if (qvMedia && qvImg) {
      qvMedia.addEventListener('mousemove', e => {
        const rect = qvMedia.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        qvImg.style.transformOrigin = `${x}% ${y}%`;
        qvImg.style.transform = 'scale(1.9)';
      });
      qvMedia.addEventListener('mouseleave', () => {
        qvImg.style.transformOrigin = 'center center';
        qvImg.style.transform = 'scale(1)';
      });
    }

    // Hero 3D Colorway Buttons
    $$('.cw-swatch').forEach(swatch => {
      swatch.addEventListener('click', () => {
        const cw = swatch.dataset.cw;
        $$('.cw-swatch').forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        if (window.Stride3D && window.Stride3D.getHero()) {
          window.Stride3D.getHero().setColorway(cw);
          toast(`Switched 3D Sneaker to ${cw.toUpperCase()}`, '👟');
        }
      });
    });

    // 3D Studio Part Color Customizer
    let currentCustomPart = 'upper';
    $$('.part-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        $$('.part-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentCustomPart = tab.dataset.part;
      });
    });

    $$('.color-option').forEach(col => {
      col.addEventListener('click', () => {
        const hex = col.dataset.color;
        if (window.Stride3D && window.Stride3D.getStudio()) {
          window.Stride3D.getStudio().setPartColor(currentCustomPart, hex);
          toast(`Updated ${currentCustomPart} color`, '🎨');
        }
      });
    });

    // 3D Studio Tool Toggles
    $('#studioExplodedBtn')?.addEventListener('click', function () {
      if (window.Stride3D && window.Stride3D.getStudio()) {
        const active = window.Stride3D.getStudio().toggleExploded();
        this.classList.toggle('active', active);
        toast(active ? 'Exploded Tech View Enabled' : 'Normal View', '⚡');
      }
    });

    $('#studioWireframeBtn')?.addEventListener('click', function () {
      if (window.Stride3D && window.Stride3D.getStudio()) {
        const active = window.Stride3D.getStudio().toggleWireframe();
        this.classList.toggle('active', active);
        toast(active ? 'CAD Wireframe Mode' : 'Solid Material Mode', '📐');
      }
    });

    $('#studioAutoSpinBtn')?.addEventListener('click', function () {
      if (window.Stride3D && window.Stride3D.getStudio()) {
        const active = window.Stride3D.getStudio().toggleAutoSpin();
        this.classList.toggle('active', active);
      }
    });

    $('#studioResetBtn')?.addEventListener('click', () => {
      if (window.Stride3D && window.Stride3D.getStudio()) {
        window.Stride3D.getStudio().resetCamera();
      }
    });

    // 3D Studio Order Custom Shoe
    $('#studioAddCustomBtn')?.addEventListener('click', () => {
      const customConfig = window.Stride3D.getStudio().getCustomConfig();
      addToCart(null, 42, 1, null, customConfig);
      setTimeout(() => $('#cartDrawerOverlay').classList.add('active'), 400);
    });

    // Order Tracking Form
    $('#trackOrderBtn')?.addEventListener('click', () => trackOrder());
    $('#orderTrackInput')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') trackOrder();
    });

    // FAQ Accordion
    $$('.faq-q').forEach(q => {
      q.addEventListener('click', () => {
        const item = q.closest('.faq-item');
        item.classList.toggle('open');
      });
    });

    // Contact Form Submit
    $('#supportForm')?.addEventListener('submit', e => {
      e.preventDefault();
      e.target.reset();
      toast('Support ticket submitted! We will reply within 2 hours.', '✉️');
    });

    // Newsletter Footer
    $('#footerNewsletterForm')?.addEventListener('submit', e => {
      e.preventDefault();
      e.target.reset();
      toast('Subscribed! Promo code STRIDE10 sent to your email.', '🎁');
    });

    // Currency Selector
    const currSelect = $('#currencySelect');
    if (currSelect) {
      currSelect.addEventListener('change', () => {
        currentCurrency = currSelect.value;
        renderHomeFeatured();
        renderShopGrid();
        renderCart();
        toast(`Currency switched to ${currentCurrency}`, '💱');
      });
    }

    // Sort Dropdown
    $('#shopSortSelect')?.addEventListener('change', e => {
      currentSort = e.target.value;
      renderShopGrid();
    });

    // Brand Dropdown
    $('#shopBrandSelect')?.addEventListener('change', e => {
      currentBrand = e.target.value;
      renderShopGrid();
    });

    // Scroll Progress & Back to Top
    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docH > 0 ? (scrollY / docH) * 100 : 0;
      $('#prog').style.width = `${progress}%`;

      $('#siteHeader').classList.toggle('scrolled', scrollY > 40);
      $('#backToTop').classList.toggle('active', scrollY > 500);
    });

    $('#backToTop')?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Flash Sale Countdown Timer
    function startCountdown() {
      function updateTimer() {
        const now = new Date();
        const end = new Date(now);
        end.setHours(23, 59, 59, 999);
        let diff = Math.floor((end - now) / 1000);
        if (diff < 0) diff = 0;

        const h = String(Math.floor(diff / 3600)).padStart(2, '0');
        const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const s = String(diff % 60).padStart(2, '0');

        const hEl = $('#timerHours');
        const mEl = $('#timerMins');
        const sEl = $('#timerSecs');
        if (hEl) hEl.textContent = h;
        if (mEl) mEl.textContent = m;
        if (sEl) sEl.textContent = s;
      }
      updateTimer();
      setInterval(updateTimer, 1000);
    }
    startCountdown();
  }

  /* =========================================================
     8. APP INITIALIZATION
     ========================================================= */
  function init() {
    updateBadges();
    renderCategoryChips();
    renderHomeFeatured();
    renderShopGrid();
    bindEvents();

    // Check URL Hash for initial route
    const initialHash = window.location.hash.replace('#', '') || 'home';
    navigateTo(initialHash, false);

    // Initialize 3D Hero Canvas
    if (window.Stride3D) {
      window.Stride3D.initHero3D('hero3dCanvas', 'hero3dStage');
    }

    // Dismiss Preloader
    window.addEventListener('load', () => {
      setTimeout(() => {
        $('#pre')?.classList.add('hide');
      }, 450);
    });
  }

  // Global API
  window.StrideApp = {
    nav: navigateTo,
    openQuickView: openQuickView,
    closeModals: closeModals,
    closeCart: () => $('#cartDrawerOverlay').classList.remove('active'),
    trackSpecific: (id) => {
      closeModals();
      navigateTo('contact');
      setTimeout(() => trackOrder(id), 200);
    }
  };

  document.addEventListener('DOMContentLoaded', init);
})();
