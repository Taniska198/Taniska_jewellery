const $ = selector => document.querySelector(selector);
const byId = id => products.find(item => item.id === id);
const money = value => '₹' + value.toLocaleString('en-IN');
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const drawer = $('#drawer');
const content = $('#panelContent');
const footer = $('#panelFooter');
const search = $('#searchInput');
const category = $('#categoryFilter');
const price = $('#priceFilter');
const sort = $('#sort');

function readList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

const cart = new Map();
for (const entry of readList('jewelleryCart')) {
  if (byId(entry?.id) && Number.isSafeInteger(entry.quantity) && entry.quantity > 0) {
    cart.set(entry.id, entry.quantity);
  }
}
const wishes = new Set(readList('taniskaWishlist').filter(byId));

function updateCounts() {
  const count = [...cart.values()].reduce((sum, n) => sum + n, 0);
  $('#cartCount').textContent = count;
  $('#cartButton').setAttribute('aria-label', `Shopping bag, ${count} items`);
  $('#wishCount').hidden = !wishes.size;
  $('#wishCount').textContent = wishes.size;
  $('#wishButton').setAttribute('aria-label', `Wishlist, ${wishes.size} items`);
}

function save() {
  updateCounts();
  try {
    const items = [...cart].map(([id, quantity]) => ({id, quantity}));
    localStorage.setItem('jewelleryCart', JSON.stringify(items));
    localStorage.setItem('taniskaWishlist', JSON.stringify([...wishes]));
  } catch {
    // Private browsing may disable storage. The bag still works in this tab.
  }
}

let timer;
function notify(message) {
  clearTimeout(timer);
  $('#toast').textContent = message;
  timer = setTimeout(() => { $('#toast').textContent = ''; }, 2300);
}

function photo(product) {
  if (product.image) return `<img class="photo" src="${product.image}" alt="">`;
  const [x, y] = product.tile;
  return `<span class="photo" style="--x:${x * 50}%;--y:${y * 50}%"></span>`;
}
const priceLabel = p => `<p class="price">${money(p.price)} <span class="discount">${p.discount}</span></p>`;
const buyButton = p => `<button class="cta buy" data-buy="${p.id}" aria-label="Buy ${p.name} now">Buy Now</button>`;
const addButton = p => `<button class="cta add" data-add="${p.id}" aria-label="Add ${p.name} to bag">Add to Bag</button>`;
const saveButton = p => `<button class="icon save" data-save="${p.id}" aria-label="Save ${p.name} to wishlist"
  aria-pressed="${wishes.has(p.id)}">${icon('heart')}</button>`;

// Catalogue search combines words in any order with the selected filters.
function filterProducts() {
  const words = search.value.trim().toLowerCase().split(/\s+/);
  const matches = products.filter(p => {
    const text = [p.name, p.category, p.type, p.discount].join(' ').toLowerCase();
    return words.every(word => text.includes(word))
      && ['All', p.category, p.type].includes(category.value)
      && (price.value === 'all' || p.price <= Number(price.value));
  });
  if (sort.value !== 'featured') {
    matches.sort((a,b) => sort.value === 'asc' ? a.price - b.price : b.price - a.price);
  }
  $('#clear').hidden = !search.value && category.value === 'All' && price.value === 'all' && sort.value === 'featured';
  $('#matches').textContent = matches.length + (matches.length === 1 ? ' piece' : ' pieces');
  $('#productContainer').innerHTML = matches.map(p => `
    <article class="product">
      <button class="inspect" data-view="${p.id}" aria-label="View ${p.name}">
        ${photo(p)}<span class="name">${p.name}</span>
      </button>
      ${saveButton(p)}${priceLabel(p)}${addButton(p)}${buyButton(p)}
    </article>`).join('') || `
    <div class="empty"><h3>No pieces match your search</h3>
      <p>Try another style or a higher price limit.</p>
      <a class="cta" href="#products" data-shop="All">View all jewellery</a></div>`;
}

function resetFilters(value = 'All') {
  search.value = '';
  category.value = value;
  price.value = 'all';
  sort.value = 'featured';
  filterProducts();
}
search.addEventListener('input', filterProducts);
for (const control of [category,price,sort]) control.addEventListener('change', filterProducts);
$('#clear').onclick = () => { resetFilters(); search.focus(); };
$('#searchButton').onclick = () => {
  resetFilters();
  search.focus({preventScroll:true});
  $('#products').scrollIntoView();
};

// A native dialog handles focus containment, Escape and focus restoration.
function openPanel(title, body, actions = '', keepPosition = false) {
  const top = keepPosition ? content.scrollTop : 0;
  $('#drawerTitle').textContent = title;
  content.innerHTML = body;
  footer.innerHTML = actions;
  if (!drawer.open) drawer.showModal();
  else if (!keepPosition) $('#closePanel').focus();
  content.scrollTop = top;
}
$('#closePanel').onclick = () => drawer.close();
drawer.onclick = e => { if (e.target === drawer) drawer.close(); };

function viewProduct(p) {
  openPanel('Product details', `<div class="detail">
    ${photo(p)}
    <p class="eyebrow">${p.category} · ${p.type}</p>
    <div class="line"><h3>${p.name}</h3>${saveButton(p)}</div>
    ${priceLabel(p)}
    <p class="note">${p.price > 5000 ? 'This piece qualifies for free shipping.' : 'Delivery ₹99. Free on orders above ₹5,000.'}</p>
  </div>`, addButton(p) + buyButton(p));
}

function emptyPanel(title, symbol, message) {
  openPanel(title, `<div class="empty">${icon(symbol)}<h3>${message}</h3>
    <a class="cta" data-shop="All" href="#products">Shop Collection</a></div>`);
}

function showWishlist(keepPosition = false) {
  if (!wishes.size) return emptyPanel('Wishlist', 'heart', 'Your wishlist is empty');
  openPanel('Wishlist', [...wishes].map(id => {
    const p = byId(id);
    return `<div class="item">${photo(p)}<div>
        <h3>${p.name}</h3>${priceLabel(p)}
        <button class="text-link" data-unsave="${id}" aria-label="Remove ${p.name} from wishlist">Remove</button>
        ${addButton(p)}
      </div></div>`;
  }).join(''), '', keepPosition);
}

function changeQuantity(id, delta) {
  const quantity = (cart.get(id) || 0) + delta;
  if (quantity > 0) cart.set(id, quantity);
  else cart.delete(id);
  save();
}

function showCart(keepPosition = false) {
  if (!cart.size) return emptyPanel('Shopping Bag', 'bag', 'Your bag is empty');
  let total = 0;
  const items = [...cart].map(([id, qty]) => {
    const p = byId(id);
    total += p.price * qty;
    return `<div class="item">${photo(p)}<div>
      <h3>${p.name}</h3><p class="price">${money(p.price * qty)}</p>
      <div class="line">
        <div class="step">
          <button data-minus="${id}" aria-label="Decrease quantity of ${p.name}">−</button>
          <span>${qty}</span>
          <button data-plus="${id}" aria-label="Increase quantity of ${p.name}">+</button>
        </div>
        <button class="text-link" data-remove="${id}" aria-label="Remove ${p.name} from bag">Remove</button>
      </div>
    </div></div>`;
  }).join('');
  openPanel('Shopping Bag', items, `
    <div class="line"><strong>Subtotal</strong><strong id="cartTotal" aria-live="polite">${money(total)}</strong></div>
    <p class="note">${total > 5000 ? 'Your bag qualifies for free shipping.' : 'Delivery ₹99. Free on orders above ₹5,000.'}</p>
    <button class="cta" id="checkoutButton">Checkout ${icon('arrow')}</button>`, keepPosition);
  $('#checkoutButton').onclick = () => beginCheckout([...cart]);
}
$('#cartButton').onclick = () => showCart();
$('#wishButton').onclick = () => showWishlist();

function toggleWish(id) {
  if (wishes.has(id)) wishes.delete(id);
  else wishes.add(id);
  save();
  document.querySelectorAll(`[data-save="${id}"]`).forEach(btn => btn.setAttribute('aria-pressed', wishes.has(id)));
  if (!drawer.open) notify(wishes.has(id) ? 'Added to wishlist' : 'Removed from wishlist');
}

document.addEventListener('click', e => {
  const target = e.target.closest('button,a');
  if (!target) return;
  const data = target.dataset;
  if (data.shop) {
    if (drawer.open) drawer.close();
    resetFilters(data.shop);
    $('#products h2').focus({preventScroll:true});
  }
  if (data.buy) beginCheckout([[+data.buy, 1]], true);
  if (data.view) viewProduct(byId(+data.view));
  if (data.add) {
    changeQuantity(+data.add, 1);
    if (drawer.open) showCart();
    else notify(byId(+data.add).name + ' added to bag');
  }
  if (data.save) toggleWish(+data.save);
  if (data.unsave) {
    toggleWish(+data.unsave);
    showWishlist(true);
    (content.querySelector('button,a') || $('#closePanel')).focus();
  }
  const id = Number(data.plus || data.minus || data.remove);
  if (id) {
    changeQuantity(id, data.plus ? 1 : data.minus ? -1 : -cart.get(id));
    showCart(true);
    const action = data.plus ? 'plus' : 'minus';
    (content.querySelector(`[data-${action}="${id}"]`) || content.querySelector('button,a')).focus({preventScroll:true});
  }
});

// Navigation: dismiss menus on selection, outside clicks, focus loss or Escape.
const nav = $('#navbar');
const menu = $('#menuToggle');
const categories = $('#categoryToggle');
function expandCategories(open) {
  categories.setAttribute('aria-expanded', open);
  $('#categoryMenu').hidden = !open;
}
function expandMenu(open) {
  menu.setAttribute('aria-expanded', open);
  menu.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
  nav.classList.toggle('open', open);
  if (!open) expandCategories(false);
}
menu.onclick = () => {
  expandMenu(!nav.classList.contains('open'));
  if (nav.classList.contains('open')) nav.querySelector('a').focus({preventScroll:true});
};
categories.onclick = () => expandCategories($('#categoryMenu').hidden);
function dismissMenus(e) {
  if (!e.target.closest('.dropdown')) expandCategories(false);
  if (!e.target.closest('nav,#menuToggle') || (e.type === 'click' && e.target.closest('a'))) expandMenu(false);
}
document.addEventListener('click', dismissMenus);
document.addEventListener('focusin', dismissMenus);
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || drawer.open) return;
  if (!$('#categoryMenu').hidden) {
    expandCategories(false);
    categories.focus();
  } else if (nav.classList.contains('open')) {
    expandMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:900px)').addEventListener('change', () => expandMenu(false));

const sections = [$('#home'), $('#categories'), $('#products'), $('#about'), $('#contact')];
const links = [nav.children[0], categories, nav.children[1], nav.children[3], nav.children[4]];
function currentSection() {
  const boundary = $('header').offsetHeight + Math.min(150, innerHeight * 0.22);
  let index = sections.findLastIndex(section => section.getBoundingClientRect().top <= boundary);
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) index = sections.length - 1;
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', currentSection, {passive:true});
window.addEventListener('resize', currentSection);

$('#contactForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#name').value.trim();
  $('#contactMessage').textContent = `Thanks, ${name}. Demo complete. No message was sent.`;
  e.currentTarget.reset();
});
$('#contactForm').addEventListener('input', () => { $('#contactMessage').textContent = ''; });

filterProducts();
updateCounts();
currentSection();
