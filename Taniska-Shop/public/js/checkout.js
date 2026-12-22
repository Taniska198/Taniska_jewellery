// Buy Now uses a separate one-piece order. Only a successful bag order clears the bag.
function beginCheckout(selection, direct = false) {
  if (location.protocol === 'file:') {
    openPanel('Start the store', '<p class="note setup">Run npm start in the project folder and open http://127.0.0.1:3000 to place an order.</p>');
    return;
  }
  const items = selection.map(([id, quantity]) => ({id, quantity}));
  const subtotal = items.reduce((sum, i) => sum + byId(i.id).price * i.quantity, 0);
  const fee = deliveryFee(subtotal);
  const total = subtotal + fee;
  const requestId = crypto.randomUUID();
  const lines = items.map(({id,quantity}) => {
    const p = byId(id);
    return `<div class="line purchase">${photo(p)}<span>${p.name} × ${quantity}</span>
      <strong>${money(p.price * quantity)}</strong></div>`;
  }).join('');
  openPanel('Checkout', `
    <button class="text-link" id="reviewBack">← ${direct ? 'Product details' : 'Edit bag'}</button>
    ${lines}
    <div class="line cost"><span>Subtotal</span>${money(subtotal)}</div>
    <div class="line cost"><span>Delivery</span>${fee ? money(fee) : 'Free'}</div>
    <form id="delivery">
      <h3 class="wide">Delivery address</h3>
      <label class="wide">Full name<input name="name" autocomplete="name" required minlength="2" maxlength="80"></label>
      <label class="wide">Mobile number<input name="phone" type="tel" autocomplete="tel-national" inputmode="numeric" placeholder="10 digits without +91" maxlength="10" pattern="[6-9][0-9]{9}" required></label>
      <label class="wide">House, street and locality<input name="address" autocomplete="address-line1" required minlength="5" maxlength="200"></label>
      <label>City<input name="city" autocomplete="address-level2" required maxlength="80"></label>
      <label>State / UT<input name="state" autocomplete="address-level1" required maxlength="80"></label>
      <label class="wide">PIN code<input name="pin" autocomplete="postal-code" inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6" required></label>
      <p class="wide note">India · Cash on delivery. This local store saves your details on this computer. Use sample details for testing.</p>
    </form>`,
    `<div class="line"><strong>Pay on delivery</strong><strong>${money(total)}</strong></div>
     <p role="alert" id="orderError"></p>
     <button class="cta" type="submit" form="delivery" id="place">Place Order ${icon('arrow')}</button>`);
  $('#reviewBack').onclick = () => direct ? viewProduct(byId(items[0].id)) : showCart();
  const form = $('#delivery');
  const preventClose = e => e.preventDefault();
  form.onsubmit = async event => {
    event.preventDefault();
    if ($('#place').disabled) return;
    const customer = Object.fromEntries(new FormData(form));
    const controls = [...form.elements, $('#closePanel'), $('#reviewBack')];
    controls.forEach(el => el.disabled = true);
    drawer.addEventListener('cancel', preventClose);
    const outside = drawer.onclick;
    drawer.onclick = null;
    $('#place').textContent = 'Placing order…';
    $('#orderError').textContent = '';
    let result;
    try {
      const response = await fetch('/api/orders', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({requestId, customer, items, expectedTotal:total}),
        signal:AbortSignal.timeout(15000)
      });
      const data = await response.json();
      if (!response.ok) $('#orderError').textContent = data.error || 'Check your order details.';
      else result = data;
    } catch {
      $('#orderError').textContent = 'Order unconfirmed. Check the server and retry here to avoid duplicates.';
    } finally {
      drawer.removeEventListener('cancel', preventClose);
      drawer.onclick = outside;
      controls.forEach(el => el.disabled = false);
      $('#place').textContent = 'Place Order';
    }
    if (!result) return;
    if (!direct) { cart.clear(); save(); }
    openPanel('Order received', `
      <div class="receipt"><p class="eyebrow">Taniska Jewels</p><h3>Thank you for your order.</h3>
      <p class="note">Order reference</p><p class="reference"></p></div>
      ${lines}
      <div class="line cost"><span>Delivery</span>${fee ? money(fee) : 'Free'}</div>
      <div class="line cost"><strong>Due on delivery</strong><strong>${money(result.total)}</strong></div>
      <p class="note setup">Saved locally. No payment has been collected or shipment arranged.</p>`,
      '<a class="cta" href="#products" data-shop="All">Continue Shopping</a>');
    $('.reference').textContent = result.id;
  };
}
