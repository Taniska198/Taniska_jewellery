const test = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {createServer,database} = require('../server');

test('COD pricing, validation, retry and privacy', async t => {
  const db = database(':memory:');
  const server = createServer(db);
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => { server.close(); db.close(); });
  const base = 'http://127.0.0.1:'+server.address().port;
  const customer = {name:'Test Buyer',phone:'9999999999',address:'Example lane',city:'Pune',state:'Maharashtra',pin:'411001'};
  const order = {requestId:randomUUID(),customer,items:[{id:3,quantity:1,price:1}],expectedTotal:4599};
  const send = patch => fetch(base+'/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...order,...patch})});
  const first = await send({});
  assert.equal(first.status,201);
  const receipt = await first.json();
  assert.equal(receipt.total,4599);
  assert.deepEqual(await (await send({})).json(),receipt);
  assert.equal((await send({customer:{...customer,name:'Other'}})).status,409);
  assert.equal((await send({expectedTotal:1})).status,409);
  for (const items of [[],[{id:1,quantity:-1}],[{id:20,quantity:1}],[{id:3,quantity:1.1}], [...order.items,...order.items]]) {
    assert.equal((await send({items})).status,400);
  }
  assert.equal((await send({customer:{...customer,pin:'123'}})).status,400);
  assert.equal((await send({requestId:randomUUID(),items:[{id:3,quantity:2}],expectedTotal:9000})).status,201);
  assert.equal(db.prepare('SELECT count(*) AS n FROM orders').get().n,2);
  for (const url of ['/api/orders','/data/orders.sqlite','/server.js']) assert.equal((await fetch(base+url)).status,404);
});
