const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const {DatabaseSync} = require('node:sqlite');
const {products, deliveryFee} = require('./public/js/catalog');

function database(filename) {
  const db = new DatabaseSync(filename);
  db.exec(`CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, request_id TEXT UNIQUE NOT NULL,
    created TEXT DEFAULT CURRENT_TIMESTAMP, customer TEXT NOT NULL,
    items TEXT NOT NULL, subtotal INTEGER, shipping INTEGER, total INTEGER,
    payment TEXT DEFAULT 'COD - unpaid', status TEXT DEFAULT 'Received'
  )`);
  return db;
}

function json(res, status, body) {
  res.writeHead(status, {'Content-Type':'application/json', 'Cache-Control':'no-store'});
  res.end(JSON.stringify(body));
}

function storeOrder(db, body, res) {
  const {requestId, customer, items, expectedTotal} = body || {};
  const invalid = message => json(res, 400, {error:message});
  if (typeof requestId !== 'string' || !/^[a-f0-9-]{36}$/i.test(requestId)) return invalid('Missing checkout reference.');
  const address = {};
  for (const key of ['name','phone','address','city','state','pin']) {
    const val = customer?.[key];
    if (typeof val !== 'string' || !val.trim() || val.length > 200 || /[\x00-\x1f]/.test(val))
      return invalid('Please check the delivery details.');
    address[key] = val.trim();
  }
  if (!/^[6-9]\d{9}$/.test(address.phone) || !/^[1-9]\d{5}$/.test(address.pin) ||
      address.address.length < 5 || address.name.length < 2)
    return invalid('Check your name, address, Indian mobile number and PIN code.');
  if (!Array.isArray(items) || !items.length || items.length > products.length) return invalid('Check your bag.');
  const lines = [];
  let subtotal = 0;
  for (const item of items) {
    const product = products.find(p => p.id === item?.id);
    if (!product || lines.some(p => p.id === product.id) ||
        !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 99)
      return invalid('Select 1 to 99 of each available product.');
    lines.push({id:product.id, name:product.name, price:product.price, quantity:item.quantity});
    subtotal += product.price * item.quantity;
  }
  const shipping = deliveryFee(subtotal);
  const total = subtotal + shipping;
  if (total !== expectedTotal) return json(res,409,{error:'Prices changed. Reload the store and review your bag.'});
  const customerJSON = JSON.stringify(address);
  const itemsJSON = JSON.stringify(lines);
  const id = 'TJ-' + randomUUID().toUpperCase();
  const saved = db.prepare(`INSERT INTO orders(id, request_id, customer, items, subtotal, shipping, total)
    VALUES(?,?,?,?,?,?,?) ON CONFLICT(request_id) DO NOTHING`)
    .run(id, requestId, customerJSON, itemsJSON, subtotal, shipping, total);
  if (saved.changes) return json(res,201,{id,total});
  const old = db.prepare('SELECT * FROM orders WHERE request_id=?').get(requestId);
  if (old.customer !== customerJSON || old.items !== itemsJSON || old.total !== total)
    return json(res,409,{error:'This reference is already used. Check existing orders before starting again.'});
  return json(res,200,{id:old.id,total:old.total});
}

const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.webp':'image/webp'};
function createServer(db) {
  return http.createServer(async (req,res) => {
    try {
      const url = req.url.split('?')[0];
      if (url === '/api/orders' && req.method === 'POST') {
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res,415,{error:'JSON required.'});
        let raw = '';
        req.setEncoding('utf8');
        for await (const part of req) {
          raw += part;
          if (raw.length > 16000) return json(res,413,{error:'Order too large.'});
        }
        let body;
        try { body = JSON.parse(raw); }
        catch { return json(res,400,{error:'Invalid JSON.'}); }
        return storeOrder(db,body,res);
      }
      const file = url === '/' ? '/index.html' : url;
      const type = types[path.extname(file)];
      if (req.method !== 'GET' || !type || !/^\/(?:index\.html|(?:images|fonts|css|js)\/[\w.-]+)$/.test(file))
        return json(res,404,{error:'Not found'});
      const asset = path.join(__dirname,'public',file);
      if (!fs.existsSync(asset)) return json(res,404,{error:'Not found'});
      res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});
      fs.createReadStream(asset).on('error',()=>res.destroy()).pipe(res);
    } catch {
      json(res,500,{error:'Could not confirm your order. Retry from this page.'});
    }
  });
}

if (require.main === module) {
  const dir = path.join(__dirname,'data');
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const db = database(path.join(dir,'orders.sqlite'));
  if (process.argv.includes('--orders')) {
    for (const row of db.prepare('SELECT * FROM orders ORDER BY rowid DESC').all()) {
      delete row.request_id;
      console.log({...row,customer:JSON.parse(row.customer),items:JSON.parse(row.items)});
    }
    db.close();
  } else {
const port = Number(process.env.PORT || 3000);

createServer(db).listen(port, '0.0.0.0', () => {
    console.log(`Taniska Jewels running on port ${port}`);
});
  }
}
module.exports = {createServer,database};
