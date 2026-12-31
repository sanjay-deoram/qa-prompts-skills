// Practice application: a page and an API for editing the quantity of a draft.
// It keeps made-up data in memory and listens only on this computer.
//
//   node server.mjs                        then open http://127.0.0.1:4300
//   BUG=lost-input node server.mjs         a refused save clears what the user typed
//   BUG=silent-overwrite node server.mjs   the API answers 409 but stores the change anyway
//   BUG=wrong-limit node server.mjs        100 is refused, although it is allowed
//   BUG=silent-failure node server.mjs     the page says nothing when the connection is lost
//   BUG=slow-under-load node server.mjs    every save waits until the one before it is finished
//   BUG=flaky node server.mjs              every fifth save fails with 503, starting with the first
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { setTimeout as wait } from 'node:timers/promises';
import { isValidQuantity } from './quantity.mjs';

const bug = process.env.BUG;
const drafts = new Map();
let saves = 0;
let lastSave = Promise.resolve();

function createDraft(quantity) {
  const draft = { id: randomUUID().slice(0, 8), quantity, version: 1 };
  drafts.set(draft.id, draft);
  return draft;
}

const page = id => `<!doctype html>
<html lang="en">
<title>Edit draft</title>
<link rel="icon" href="data:,">
<h1>Edit draft</h1>
<form>
  <label for="quantity">Quantity</label>
  <input id="quantity" type="number" min="1" max="100" required>
  <button>Save</button>
</form>
<p id="message"></p>
<script type="module">
  const [form, field, message] = ['form', '#quantity', '#message'].map(s => document.querySelector(s));
  const url = '/api/drafts/${id}';
  let draft = await (await fetch(url)).json();
  field.value = draft.quantity;

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const body = JSON.stringify({ quantity: field.valueAsNumber, version: draft.version });
    const response = await fetch(url, { method: 'PUT', body })${bug === 'silent-failure' ? '' : '.catch(() => ({}))'};
    if (response.ok) draft = await response.json();
    if (!response.ok && ${bug === 'lost-input'}) field.value = draft.quantity;
    message.role = response.ok ? 'status' : 'alert';
    message.textContent = response.ok ? 'Saved'
      : response.status === 409 ? 'Someone else changed this draft' : 'Not saved. Try again.';
  });
</script>
</html>`;

async function api(request, id) {
  const text = await new Response(request).text();
  const { quantity, version } = text ? JSON.parse(text) : {};
  const valid = isValidQuantity(quantity);
  if (request.method === 'POST' && !id) return valid ? [201, createDraft(quantity)] : [400, { code: 'invalid_quantity' }];

  const draft = drafts.get(id);
  if (!draft) return [404, { code: 'not_found' }];
  if (request.method === 'GET') return [200, draft];
  if (request.method === 'DELETE') return drafts.delete(id), [200, {}];
  if (request.method !== 'PUT') return [405, { code: 'method_not_allowed' }];
  if (bug === 'flaky' && saves++ % 5 === 0) return [503, { code: 'unavailable' }];
  if (!valid) return [400, { code: 'invalid_quantity' }];
  if (bug === 'slow-under-load') await (lastSave = lastSave.then(() => wait(100)));

  const conflict = version !== draft.version;
  if (!conflict || bug === 'silent-overwrite') Object.assign(draft, { quantity, version: draft.version + 1 });
  return conflict ? [409, { code: 'version_conflict' }] : [200, draft];
}

createServer(async (request, response) => {
  try {
    const [, area, ...rest] = new URL(request.url, 'http://localhost').pathname.split('/');
    if (area === '') return response.writeHead(302, { location: `/drafts/${createDraft(10).id}` }).end();
    if (area === 'drafts' && drafts.has(rest[0])) return response.setHeader('content-type', 'text/html').end(page(rest[0]));
    const [status, body] = area === 'api' && rest[0] === 'drafts' ? await api(request, rest[1]) : [404, { code: 'not_found' }];
    response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  } catch {
    response.writeHead(400, { 'content-type': 'application/json' }).end('{"code":"bad_request"}');
  }
}).listen(4300, '127.0.0.1', () => console.log('Open http://127.0.0.1:4300'));
