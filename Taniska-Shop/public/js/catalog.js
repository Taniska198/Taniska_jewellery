// Original IDs, prices and discounts are retained. Each tile is [column, row]
// in the three-by-three product image. An individual image path also works.
const products = [
  {id: 1, name: 'Golden Elegance Ring', category: 'Gold', type: 'Rings', price: 12500, discount: '15% OFF', tile: [0, 0]},
  {id: 2, name: 'Diamond Shine Necklace', category: 'Diamond', type: 'Necklaces', price: 25000, discount: '10% OFF', tile: [2, 0]},
  {id: 3, name: 'Classic Silver Earrings', category: 'Silver', type: 'Earrings', price: 4500, discount: '20% OFF', tile: [2, 2]},
  {id: 4, name: 'Royal Gold Bracelet', category: 'Gold', type: 'Bracelets', price: 8500, discount: '12% OFF', tile: [0, 1]},
  {id: 5, name: 'Luxury Diamond Ring', category: 'Diamond', type: 'Rings', price: 35000, discount: '15% OFF', tile: [1, 1]},
  {id: 6, name: 'Silver Chain Necklace', category: 'Silver', type: 'Necklaces', price: 6500, discount: '10% OFF', tile: [2, 1]},
  {id: 7, name: 'Pearl Drop Earrings', category: 'Silver', type: 'Earrings', price: 5500, discount: '15% OFF', tile: [0, 2]},
  {id: 8, name: 'Diamond Bracelet', category: 'Diamond', type: 'Bracelets', price: 42000, discount: '18% OFF', tile: [1, 2]}
];

function deliveryFee(subtotal) {
  return subtotal > 5000 ? 0 : 99;
}
if (typeof module !== 'undefined') module.exports = {products, deliveryFee};
