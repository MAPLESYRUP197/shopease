// Integration test: exercises the same HTTP flow the frontend uses.
// Usage: node scripts/smoke-test.mjs [baseUrl]   (default http://localhost:8080/api)
const BASE = process.argv[2] ?? 'http://localhost:8080/api';

let passed = 0;
async function step(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ok   ${name}`);
  } catch (err) {
    console.error(`  FAIL ${name}: ${err.message}`);
    process.exit(1);
  }
}

async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function expect(cond, msg) {
  if (!cond) throw new Error(msg);
}

const cartId = crypto.randomUUID();
const email = `smoke-${Date.now()}@example.com`;
let product;
let orderId;

console.log(`Running smoke tests against ${BASE}`);

await step('health check responds', async () => {
  const { status, data } = await call('GET', '/health');
  expect(status === 200 && data.status === 'ok', `got ${status}`);
});

await step('product catalogue loads with seeded items', async () => {
  const { status, data } = await call('GET', '/products');
  expect(status === 200 && Array.isArray(data) && data.length >= 6, 'expected at least 6 products');
  product = data.find((p) => p.stock > 0);
  expect(product, 'no in-stock product');
});

await step('empty cart returns zero count', async () => {
  const { data } = await call('GET', `/cart/${cartId}`);
  expect(data.count === 0 && data.totalCents === 0, 'cart should start empty');
});

await step('add item to cart', async () => {
  const { status, data } = await call('POST', `/cart/${cartId}/items`, { productId: product.id, quantity: 2 });
  expect(status === 201 || status === 200, `status ${status}`);
  expect(data.count === 2, `count should be 2, got ${data.count}`);
  expect(data.totalCents === product.priceCents * 2, 'total mismatch');
});

await step('update quantity in cart', async () => {
  const { status, data } = await call('PATCH', `/cart/${cartId}/items/${product.id}`, { quantity: 3 });
  expect(status === 200 && data.count === 3, `count should be 3, got ${data.count}`);
});

await step('reject invalid input with a validation error', async () => {
  const { status, data } = await call('PATCH', `/cart/${cartId}/items/${product.id}`, { quantity: 999 });
  expect(status === 400, `expected 400, got ${status}`);
  expect(Array.isArray(data.message), 'validation messages should be an array');
});

await step('reject checkout with a bad postal code', async () => {
  const { status } = await call('POST', '/orders', {
    cartId, fullName: 'Test User', address: '1 Test Street', city: 'Islamabad', postalCode: '!!',
  });
  expect(status === 400, `expected 400, got ${status}`);
});

await step('place an order and clear the cart', async () => {
  const { status, data } = await call('POST', '/orders', {
    cartId, fullName: 'Test User', address: '1 Test Street', city: 'Islamabad', postalCode: '44000',
  });
  expect(status === 201 || status === 200, `status ${status}`);
  expect(data.totalCents === product.priceCents * 3, 'order total mismatch');
  orderId = data.id;
  const cart = await call('GET', `/cart/${cartId}`);
  expect(cart.data.count === 0, 'cart should be empty after order');
});

await step('fetch the placed order', async () => {
  const { status, data } = await call('GET', `/orders/${orderId}`);
  expect(status === 200 && data.items.length === 1, 'order not retrievable');
});

await step('sign up a new user', async () => {
  const { status, data } = await call('POST', '/auth/signup', { name: 'Smoke Tester', email, password: 'secret123' });
  expect(status === 201 || status === 200, `status ${status}`);
  expect(data.passwordHash === undefined, 'password hash must not leak');
});

await step('log in with the new user', async () => {
  const { status, data } = await call('POST', '/auth/login', { email, password: 'secret123' });
  expect(status === 200 && data.email === email, `status ${status}`);
});

await step('reject a wrong password', async () => {
  const { status } = await call('POST', '/auth/login', { email, password: 'wrong-pass' });
  expect(status === 401, `expected 401, got ${status}`);
});

console.log(`\n${passed} checks passed`);
