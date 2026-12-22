# Taniska Jewels | Step 2 · Cash on delivery

## Run on Windows, macOS or Linux

1. Extract the ZIP and open Taniska-Shop in VS Code.
2. Open a terminal in the folder containing package.json. Use Node.js 24 or later with npm.
3. Run `npm start` and open [Taniska Jewels](http://127.0.0.1:3000).
4. In another terminal in the same folder, run `npm run orders` to inspect saved orders. This prints delivery details. Keep that terminal private.
5. Stop the server with Ctrl+C. Data remains in data/orders.sqlite. Run `npm test` for the API tests using an isolated in-memory database.

No npm install, database setup or payment keys are needed. Opening index.html directly or using VS Code Live Server will bypass the Node order API. The bag and wishlist are browser-local and start separately for this new origin.

## File structure

| Path | Purpose |
| --- | --- |
| package.json | Start, order inspection and test commands |
| server.js | Local HTTP server, POST /api/orders, validation and SQLite storage |
| public/index.html | Storefront and shopping panel |
| public/css/style.css | Responsive theme |
| public/css/checkout.css | Buy buttons, delivery form and receipt |
| public/js/catalog.js | Shared products, rupee prices and delivery fee |
| public/js/script.js | Product list, filters, bag, wishlist and purchase actions |
| public/js/checkout.js | Delivery form, order submission and confirmation |
| public/images/ | AI-generated demonstration jewellery images |
| public/fonts/ | Bundled fonts and licences |
| tests/orders.test.js | Order API tests |
| data/orders.sqlite | Created on first server start, excluded from source control |

## Try it with fictional details

Add a ring to the bag. Use Buy Now on the Classic Silver Earrings. Enter a sample name, ten-digit Indian mobile number, street address, city, state and six-digit PIN. Place the order and check the receipt for ₹4,599 including ₹99 shipping. Return to the bag and check out the ring for ₹12,500 with free shipping.

Buy Now orders one piece independently. To buy more, use Add to Bag and adjust quantities. Each order accepts 1–99 of each product. The server recalculates prices from the catalogue. The listed price is the selling price. Discount badges are informational. The delivery fee is ₹99 up to ₹5,000 and zero above ₹5,000. Change deliveryFee in catalog.js and update corresponding storefront copy and tests if changing the policy. Restart the server and refresh the page after edits.

The browser sends a request ID, product IDs, quantities, customer address and expected total. Retrying from the same form reuses the request ID. If confirmation is interrupted, check saved orders before creating a new checkout. Receipts are saved as orders with status Received and payment COD - unpaid.

## Local development scope

This store runs on the local computer. It records orders but does not collect money, book couriers, check actual delivery coverage, reserve inventory or send notifications. The contact form remains a demo. Use fictional details. Customer records are stored in a local unencrypted database. Keep data private and out of shared ZIPs. For public use, plan access controls, customer data protection, abuse prevention, inventory and fulfilment before deployment.
