import { PRODUCTS, CATEGORIES } from '../data/products.js';
import { CHRISTMAS_PRODUCTS } from '../data/christmas.js';
import { Cart } from './cart.js';
import { openWhatsAppWithCart, buildWhatsAppUrl, buildEmptyCartMessage } from './whatsapp.js';
import { renderCategories, renderProducts, updateProductControls, renderCartItems, showToast, formatPrice } from './ui.js';

const ALL_PRODUCTS = [...PRODUCTS, ...CHRISTMAS_PRODUCTS];
const cart = new Cart(ALL_PRODUCTS);
let activeCategory = 'todos';

const els = {
  header: document.getElementById('header'),
  heroSentinel: document.getElementById('heroSentinel'),
  categoriesTrack: document.getElementById('categoriesTrack'),
  menuGrid: document.getElementById('menuGrid'),
  christmasGrid: document.getElementById('christmasGrid'),
  headerWhatsapp: document.getElementById('headerWhatsapp'),
  ctaWhatsapp: document.getElementById('ctaWhatsapp'),
  footerWhatsapp: document.getElementById('footerWhatsapp'),
  cartToggle: document.getElementById('cartToggle'),
  cartCount: document.getElementById('cartCount'),
  cartOverlay: document.getElementById('cartOverlay'),
  cartDrawer: document.getElementById('cartDrawer'),
  cartClose: document.getElementById('cartClose'),
  cartItems: document.getElementById('cartItems'),
  cartEmpty: document.getElementById('cartEmpty'),
  cartFooter: document.getElementById('cartFooter'),
  cartTotal: document.getElementById('cartTotal'),
  cartDelivery: document.getElementById('cartDelivery'),
  deliveryAddressForm: document.getElementById('deliveryAddressForm'),
  deliveryStreet: document.getElementById('deliveryStreet'),
  deliveryNeighborhood: document.getElementById('deliveryNeighborhood'),
  deliveryNumber: document.getElementById('deliveryNumber'),
  deliveryAdditionalInfo: document.getElementById('deliveryAdditionalInfo'),
  cartDeliveryRow: document.getElementById('cartDeliveryRow'),
  cartDeliveryFee: document.getElementById('cartDeliveryFee'),
  cartCheckout: document.getElementById('cartCheckout'),
  cartClear: document.getElementById('cartClear'),
  floatingCart: document.getElementById('floatingCart'),
  floatingCartBtn: document.getElementById('floatingCartBtn'),
  floatingCartCount: document.getElementById('floatingCartCount'),
  floatingCartTotal: document.getElementById('floatingCartTotal'),
  toast: document.getElementById('toast'),
  year: document.getElementById('year'),
};

function getVisibleProducts() {
  if (activeCategory === 'todos') return PRODUCTS;
  return PRODUCTS.filter((p) => p.category === activeCategory);
}

const productHandlers = {
  add(id) {
    cart.add(id);
    const product = ALL_PRODUCTS.find((p) => p.id === id);
    showToast(els.toast, `${product.name} adicionado ao pedido`);
  },
  increase(id) {
    cart.increase(id);
  },
  decrease(id) {
    cart.decrease(id);
  },
};

function renderMenu() {
  renderProducts(els.menuGrid, getVisibleProducts(), cart, productHandlers);
}
function renderChristmasProducts() {
  renderProducts(els.christmasGrid, CHRISTMAS_PRODUCTS, cart, productHandlers);
}

function setActiveCategory(id) {
  activeCategory = id;
  renderCategories(els.categoriesTrack, CATEGORIES, activeCategory, setActiveCategory);
  renderMenu();
}

function openCart() {
  els.cartDrawer.classList.add('cart-drawer--open');
  els.cartDrawer.setAttribute('aria-hidden', 'false');
  els.cartOverlay.hidden = false;
  els.cartToggle.setAttribute('aria-expanded', 'true');
  document.body.classList.add('no-scroll');
}

function closeCart() {
  els.cartDrawer.classList.remove('cart-drawer--open');
  els.cartDrawer.setAttribute('aria-hidden', 'true');
  els.cartOverlay.hidden = true;
  els.cartToggle.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('no-scroll');
}

function getDeliveryAddress() {
  const requiredFields = [
    els.deliveryStreet,
    els.deliveryNeighborhood,
    els.deliveryNumber,
  ];

  requiredFields.forEach((field) => {
    field.setCustomValidity(field.value.trim() ? '' : 'Este campo é obrigatório.');
  });

  if (!els.deliveryAddressForm.reportValidity()) return null;

  return {
    street: els.deliveryStreet.value.trim(),
    neighborhood: els.deliveryNeighborhood.value.trim(),
    number: els.deliveryNumber.value.trim(),
    additionalInfo: els.deliveryAdditionalInfo.value.trim(),
  };
}

function updateCartUI(state) {
  const { items, itemCount, delivery, deliveryFee, grandTotal } = state;

  els.cartCount.textContent = itemCount;
  els.cartCount.hidden = itemCount === 0;

  renderCartItems(els.cartItems, items);
  els.cartEmpty.hidden = items.length > 0;
  els.cartFooter.hidden = items.length === 0;
  if (els.cartDelivery) els.cartDelivery.checked = delivery;
  if (els.deliveryAddressForm) els.deliveryAddressForm.hidden = !delivery;
  if (els.cartDeliveryRow) els.cartDeliveryRow.style.display = delivery ? '' : 'none';
  if (els.cartDeliveryFee) els.cartDeliveryFee.textContent = formatPrice(deliveryFee);
  els.cartTotal.textContent = formatPrice(grandTotal);

  els.floatingCart.hidden = itemCount === 0;
  els.floatingCartCount.textContent = itemCount;
  els.floatingCartTotal.textContent = formatPrice(grandTotal);

  getVisibleProducts().forEach((product) => {
    updateProductControls(els.menuGrid, product.id, cart.getQuantity(product.id));
  });
  CHRISTMAS_PRODUCTS.forEach((product) => {
  updateProductControls(els.christmasGrid, product.id, cart.getQuantity(product.id));
});

  els.cartItems.querySelectorAll('.cart-item').forEach((row) => {
    const id = Number(row.dataset.id);
    row.querySelectorAll('button[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.action === 'increase') cart.increase(id);
        if (btn.dataset.action === 'decrease') cart.decrease(id);
        if (btn.dataset.action === 'remove') cart.remove(id);
      });
    });
  });
}

function setupHeaderScroll() {
  if (!els.heroSentinel) return;
  const observer = new IntersectionObserver(
    ([entry]) => {
      els.header.classList.toggle('header--scrolled', !entry.isIntersecting);
    },
    { rootMargin: '0px' }
  );
  observer.observe(els.heroSentinel);
}

function setupWhatsAppLinks() {
  const plainUrl = buildWhatsAppUrl(buildEmptyCartMessage());
  [els.headerWhatsapp, els.ctaWhatsapp, els.footerWhatsapp].forEach((el) => {
    if (el) el.href = plainUrl;
  });
}

function init() {
  setupWhatsAppLinks();
  setupHeaderScroll();
  setActiveCategory('todos');
  renderChristmasProducts();

  cart.onChange(updateCartUI);
  updateCartUI(cart.getState());

  els.cartToggle.addEventListener('click', openCart);
  els.cartClose.addEventListener('click', closeCart);
  els.cartOverlay.addEventListener('click', closeCart);
  els.floatingCartBtn.addEventListener('click', openCart);

  els.cartDelivery.addEventListener('change', () => {
    cart.setDelivery(els.cartDelivery.checked);
  });

  els.deliveryAddressForm.addEventListener('submit', (event) => {
    event.preventDefault();
  });

  [els.deliveryStreet, els.deliveryNeighborhood, els.deliveryNumber].forEach((field) => {
    field.addEventListener('input', () => field.setCustomValidity(''));
  });

  els.cartClear.addEventListener('click', () => {
    cart.clear();
    els.deliveryAddressForm.reset();
    closeCart();
  });

  els.cartCheckout.addEventListener('click', () => {
    const deliveryAddress = cart.getState().delivery ? getDeliveryAddress() : null;
    if (cart.getState().delivery && !deliveryAddress) return;

    openWhatsAppWithCart(
      cart.getItems(),
      cart.getGrandTotal(),
      cart.getDeliveryFee(),
      deliveryAddress
    );
    cart.clear();
    els.deliveryAddressForm.reset();
    closeCart();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && els.cartDrawer.classList.contains('cart-drawer--open')) {
      closeCart();
    }
  });

  if (els.year) {
    els.year.textContent = new Date().getFullYear();
  }
}

init();