(() => {
  'use strict';

  // Footer year
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Mobile navigation toggle
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = !mobileNav.hidden;
      mobileNav.hidden = isOpen;
      menuToggle.setAttribute('aria-expanded', String(!isOpen));
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileNav.hidden = true;
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Menu category filtering
  const filterTabs = document.querySelectorAll('.filter-tabs .tab');
  const menuCards = document.querySelectorAll('.menu-card');

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const filter = tab.dataset.filter;
      filterTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });

      menuCards.forEach((card) => {
        const matches = filter === 'all' || card.dataset.category === filter;
        card.hidden = !matches;
      });
    });
  });

  // Order bag drawer state
  const bag = new Map();
  const bagDrawer = document.getElementById('bagDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const openBagBtn = document.getElementById('openBagBtn');
  const closeBagBtn = document.getElementById('closeBagBtn');
  const bagCountEl = document.getElementById('bagCount');
  const drawerItemsEl = document.getElementById('drawerItems');
  const bagTotalEl = document.getElementById('bagTotal');
  const checkoutBtn = document.getElementById('checkoutBtn');
  const checkoutNoteEl = document.getElementById('checkoutNote');

  function setDrawerOpen(open) {
    if (!bagDrawer || !drawerBackdrop) return;
    bagDrawer.classList.toggle('open', open);
    bagDrawer.setAttribute('aria-hidden', String(!open));
    drawerBackdrop.hidden = !open;
  }

  function renderBag() {
    if (!drawerItemsEl || !bagCountEl || !bagTotalEl || !checkoutBtn) return;

    let count = 0;
    let total = 0;

    if (bag.size === 0) {
      drawerItemsEl.innerHTML =
        '<p class="empty-bag">Your bag is empty. Add a drink or bag of beans from the menu.</p>';
      bagCountEl.textContent = '0';
      bagTotalEl.textContent = '$0.00';
      checkoutBtn.disabled = true;
      return;
    }

    const fragment = document.createDocumentFragment();
    bag.forEach((item) => {
      count += item.qty;
      total += item.price * item.qty;

      const row = document.createElement('div');
      row.className = 'bag-item';

      const info = document.createElement('div');
      info.className = 'bag-item-info';

      const title = document.createElement('strong');
      title.textContent = item.name;
      const meta = document.createElement('span');
      meta.textContent = `$${item.price.toFixed(2)} each`;

      info.append(title, meta);

      const controls = document.createElement('div');
      controls.className = 'qty-controls';

      const decBtn = document.createElement('button');
      decBtn.type = 'button';
      decBtn.setAttribute('aria-label', `Decrease quantity of ${item.name}`);
      decBtn.textContent = '−';
      decBtn.addEventListener('click', () => updateQty(item.id, -1));

      const qtyText = document.createElement('span');
      qtyText.textContent = String(item.qty);

      const incBtn = document.createElement('button');
      incBtn.type = 'button';
      incBtn.setAttribute('aria-label', `Increase quantity of ${item.name}`);
      incBtn.textContent = '+';
      incBtn.addEventListener('click', () => updateQty(item.id, 1));

      controls.append(decBtn, qtyText, incBtn);
      row.append(info, controls);
      fragment.appendChild(row);
    });

    drawerItemsEl.innerHTML = '';
    drawerItemsEl.appendChild(fragment);
    bagCountEl.textContent = String(count);
    bagTotalEl.textContent = `$${total.toFixed(2)}`;
    checkoutBtn.disabled = false;
  }

  function updateQty(id, delta) {
    const existing = bag.get(id);
    if (!existing) return;
    existing.qty += delta;
    if (existing.qty <= 0) {
      bag.delete(id);
    }
    if (checkoutNoteEl) checkoutNoteEl.textContent = '';
    renderBag();
  }

  document.querySelectorAll('.menu-card .add-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.menu-card');
      if (!card) return;
      const id = card.dataset.id;
      const name = card.dataset.name;
      const price = Number.parseFloat(card.dataset.price || '0');

      const existing = bag.get(id);
      if (existing) {
        existing.qty += 1;
      } else {
        bag.set(id, { id, name, price, qty: 1 });
      }

      if (checkoutNoteEl) checkoutNoteEl.textContent = '';
      renderBag();

      const original = btn.textContent;
      btn.textContent = 'Added ✓';
      setTimeout(() => {
        btn.textContent = original;
      }, 900);
    });
  });

  if (openBagBtn) openBagBtn.addEventListener('click', () => setDrawerOpen(true));
  if (closeBagBtn) closeBagBtn.addEventListener('click', () => setDrawerOpen(false));
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', () => setDrawerOpen(false));

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (bag.size === 0) return;
      const pickupCode = Math.floor(100 + Math.random() * 900);
      bag.clear();
      renderBag();
      if (checkoutNoteEl) {
        checkoutNoteEl.textContent = `Order #${pickupCode} received — ready at the bar in ~8 minutes.`;
      }
    });
  }

  // Interactive Brew Ratio Calculator
  const BREW_PROFILES = {
    v60: {
      ratio: 16,
      temp: 93,
      time: '3:00',
      tip: 'Bloom with 2× coffee weight for 40 seconds, then pour in slow concentric circles.'
    },
    chemex: {
      ratio: 16.5,
      temp: 94,
      time: '4:15',
      tip: 'Rinse the thick bonded paper filter thoroughly first to keep cup clarity crisp.'
    },
    aeropress: {
      ratio: 14,
      temp: 90,
      time: '2:00',
      tip: 'Stir gently 3 times after adding water, steep 90 seconds, then press steadily for 30s.'
    },
    french: {
      ratio: 15,
      temp: 95,
      time: '4:00',
      tip: 'Use a coarse grind; break the crust at 4 minutes and skim foam before plunging.'
    }
  };

  const STRENGTH_MODIFIERS = {
    light: 1.07,
    balanced: 1.0,
    rich: 0.91
  };

  let activeStrength = 'balanced';

  const brewMethodEl = document.getElementById('brewMethod');
  const cupCountEl = document.getElementById('cupCount');
  const cupLabelEl = document.getElementById('cupLabel');
  const outCoffeeEl = document.getElementById('outCoffee');
  const outWaterEl = document.getElementById('outWater');
  const outTempEl = document.getElementById('outTemp');
  const outTimeEl = document.getElementById('outTime');
  const outTipEl = document.getElementById('outTip');
  const strengthPills = document.querySelectorAll('.strength-pill');

  function updateCalculator() {
    if (!brewMethodEl || !cupCountEl) return;
    const profile = BREW_PROFILES[brewMethodEl.value] || BREW_PROFILES.v60;
    const cups = Number.parseInt(cupCountEl.value, 10) || 2;
    const waterMl = cups * 250;
    const adjustedRatio = profile.ratio * (STRENGTH_MODIFIERS[activeStrength] || 1);
    const coffeeGrams = Math.round(waterMl / adjustedRatio);

    if (cupLabelEl) {
      cupLabelEl.textContent = `(${cups} ${cups === 1 ? 'cup' : 'cups'} · ${waterMl} ml)`;
    }
    if (outCoffeeEl) outCoffeeEl.textContent = `${coffeeGrams} g`;
    if (outWaterEl) outWaterEl.textContent = `${waterMl} ml`;
    if (outTempEl) outTempEl.textContent = `${profile.temp} °C`;
    if (outTimeEl) outTimeEl.textContent = profile.time;
    if (outTipEl) outTipEl.textContent = profile.tip;
  }

  if (brewMethodEl) brewMethodEl.addEventListener('change', updateCalculator);
  if (cupCountEl) cupCountEl.addEventListener('input', updateCalculator);

  strengthPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeStrength = pill.dataset.strength || 'balanced';
      strengthPills.forEach((p) => p.classList.toggle('active', p === pill));
      updateCalculator();
    });
  });

  updateCalculator();

  // Newsletter form
  const newsletterForm = document.getElementById('newsletterForm');
  const emailInput = document.getElementById('emailInput');
  const formFeedback = document.getElementById('formFeedback');

  if (newsletterForm && emailInput && formFeedback) {
    newsletterForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const email = emailInput.value.trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!valid) {
        formFeedback.textContent = 'Please enter a valid email address.';
        formFeedback.classList.add('error');
        emailInput.focus();
        return;
      }

      formFeedback.classList.remove('error');
      formFeedback.textContent = `Welcome to the First Crack dispatch — we added ${email}.`;
      newsletterForm.reset();
    });
  }
})();
