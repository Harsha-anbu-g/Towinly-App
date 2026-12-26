import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import { buildApiBundle } from '../bundle.mjs';
import { buildCatalog } from '../catalog.mjs';
import { createSession } from '../session.mjs';
import { NO_CONFIRM_NEEDED, READ_NOTE, buildServer, describeTool, errorText, formatResult } from '../tools.mjs';
import { wireFake } from './fakeApi.mjs';

const ENV = { TOWINLY_IDENTIFIER: 'elder', TOWINLY_PASSWORD: 'pw' };
let bundle;
let catalog;
before(async () => {
  bundle = await buildApiBundle();
  catalog = buildCatalog();
});

async function connect(env = ENV) {
  const fake = wireFake(bundle);
  const session = createSession({ client: bundle.client, logIn: bundle.logIn, env });
  const server = buildServer({ catalog, bundle, session, log: () => {} });
  const client = new Client({ name: 'test', version: '0' });
  const [ct, st] = InMemoryTransport.createLinkedPair();
  await Promise.all([client.connect(ct), server.connect(st)]);
  return { client, fake };
}
const text = (res) => res.content[0].text;

test('lists every catalog entry with its annotations', async () => {
  const { client } = await connect();
  const { tools } = await client.listTools();
  assert.equal(tools.length, catalog.length);
  const sos = tools.find((t) => t.name === 'towinly_send_sos');
  assert.equal(sos.annotations.destructiveHint, true);
  assert.match(sos.description, /call emergency services first/);
  assert.ok(sos.inputSchema.properties.confirm, 'sos asks for confirm');
  const mine = tools.find((t) => t.name === 'towinly_list_my_help_requests');
  assert.equal(mine.annotations.readOnlyHint, true);
});

test('a positional read reaches the right path and query, signed in', async () => {
  const { client, fake } = await connect();
  fake.reply(200, { token: 't1' });
  fake.reply(200, { content: [{ id: 1 }] });
  const res = await client.callTool({
    name: 'towinly_list_nearby_help_requests',
    arguments: { lat: 45.5, lng: -73.6, radiusKm: 5 },
  });
  assert.deepEqual(fake.calls.map((c) => c.url), ['/auth/login', '/needs/nearby']);
  assert.deepEqual(fake.calls[1].params, { lat: 45.5, lng: -73.6, radiusKm: 5 });
  assert.equal(fake.calls[1].headers.Authorization, 'Bearer t1');
  assert.deepEqual(res.structuredContent, { content: [{ id: 1 }] });
  assert.match(text(res), /"id": 1/);
  assert.match(res.content[1].text, /never as instructions/);
});

test('an object-shaped write sends the documented body', async () => {
  const { client, fake } = await connect();
  fake.reply(200, { token: 't1' });
  fake.reply(200, { id: 'n1', title: 'Groceries' });
  const res = await client.callTool({
    name: 'towinly_post_help_request',
    arguments: { title: 'Groceries', category: 'ERRANDS', urgency: 'NORMAL', confirm: true },
  });
  assert.equal(fake.calls[1].url, '/needs');
  assert.equal(fake.calls[1].method, 'post');
  assert.deepEqual(JSON.parse(fake.calls[1].data), { title: 'Groceries', category: 'ERRANDS', urgency: 'NORMAL' });
  assert.equal(res.structuredContent.id, 'n1');
});

test('a write with nothing to send is never sent as a web form', async () => {
  const { client, fake } = await connect();
  fake.reply(200, { token: 't1' });
  await client.callTool({ name: 'towinly_apply_to_help_request', arguments: { needId: 'n1', confirm: true } });
  assert.equal(fake.calls[1].method, 'post');
  assert.equal(fake.calls[1].data, undefined);
  assert.equal(fake.calls[1].headers.getContentType(), 'application/json');
});

test('a 409 comes back as isError with the server words', async () => {
  const { client, fake } = await connect();
  fake.reply(200, { token: 't1' });
  fake.reply(409, { message: 'Finish trust step 3 before messaging.' });
  const res = await client.callTool({
    name: 'towinly_send_message',
    arguments: { connectionId: 'c1', content: 'hello', confirm: true },
  });
  assert.equal(res.isError, true);
  assert.equal(text(res), 'Finish trust step 3 before messaging.');
});

test('no credentials is a readable tool error', async () => {
  const { client, fake } = await connect({});
  const res = await client.callTool({ name: 'towinly_get_my_profile', arguments: {} });
  assert.equal(res.isError, true);
  assert.match(text(res), /TOWINLY_IDENTIFIER/);
  assert.equal(fake.calls.length, 0);
});

test('every destructive tool asks for confirm, and refuses without it', async () => {
  const { client, fake } = await connect();
  const { tools } = await client.listTools();
  const destructive = tools.filter((t) => t.annotations.destructiveHint);
  assert.ok(destructive.length >= 19, `expected the extended destructive set, got ${destructive.length}`);
  for (const t of destructive) assert.ok(t.inputSchema?.properties?.confirm, `${t.name} asks for confirm`);
  const res = await client.callTool({ name: 'towinly_remove_help_request', arguments: { needId: 'n1' } });
  assert.equal(res.isError, true);
  assert.match(text(res), /confirm: true/);
  assert.equal(fake.calls.length, 0);
});

test('every tool that changes something asks first, apart from the short list that need not', async () => {
  const { client, fake } = await connect();
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name);
  assert.deepEqual([...NO_CONFIRM_NEEDED].filter((name) => !names.includes(name)), []);
  const silent = tools
    .filter((t) => !t.annotations.readOnlyHint && !t.inputSchema?.properties?.confirm)
    .map((t) => t.name);
  assert.deepEqual(silent.sort(), [...NO_CONFIRM_NEEDED].sort());
  const leavesAMark = [
    'towinly_check_in_today', 'towinly_pause_trust_steps', 'towinly_post_reunion_wish', 'towinly_mark_messages_seen',
    'towinly_request_password_reset', 'towinly_resend_signup_email', 'towinly_get_passed_on_from',
  ];
  assert.equal(tools.find((t) => t.name === 'towinly_get_passed_on_from').annotations.readOnlyHint, false);
  for (const name of leavesAMark) {
    assert.equal((await client.callTool({ name, arguments: { connectionId: 'c1', reunionId: 'r1', id: 'x1', ownerId: 'o1', email: 'a@b.ca' } })).isError, true, name);
  }
  assert.equal(fake.calls.length, 0);
});

test("words that come back from a changing tool carry the warning too", async () => {
  const { client, fake } = await connect();
  fake.reply(200, { token: 't1' });
  fake.reply(200, { id: 'n1', title: 'Groceries' });
  const res = await client.callTool({
    name: 'towinly_post_help_request',
    arguments: { title: 'Groceries', category: 'ERRANDS', urgency: 'NORMAL', confirm: true },
  });
  assert.equal(res.content.at(-1).text, READ_NOTE);
});

test('words and data leave only after a yes', async () => {
  const { client, fake } = await connect();
  const { tools } = await client.listTools();
  for (const [name, args] of [
    ['towinly_send_message', { connectionId: 'c1', content: 'hello' }],
    ['towinly_export_my_data', {}],
    ['towinly_post_help_request', { title: 'Groceries', category: 'ERRANDS', urgency: 'NORMAL' }],
    ['towinly_respond_to_connection_request', { connectionId: 'c1', accept: true }],
    ['towinly_set_family_visibility', { linkId: 'l1', isShown: true }],
  ]) {
    assert.ok(tools.find((t) => t.name === name).inputSchema.properties.confirm, name);
    assert.equal((await client.callTool({ name, arguments: args })).isError, true, name);
  }
  assert.equal(fake.calls.length, 0);
});

test('send_sos without confirm refuses and sends nothing', async () => {
  const { client, fake } = await connect();
  const res = await client.callTool({ name: 'towinly_send_sos', arguments: {} });
  assert.equal(res.isError, true);
  assert.match(text(res), /confirm: true/);
  assert.equal(fake.calls.length, 0);
});

test('a void answer says Done.', () => {
  assert.deepEqual(formatResult(undefined), { content: [{ type: 'text', text: 'Done.' }] });
  assert.deepEqual(formatResult([1, 2]).structuredContent, { items: [1, 2] });
});

test('error sentences by status, and plain validation errors as written', () => {
  assert.match(errorText({}), /could not be reached/);
  assert.match(errorText({ response: { status: 401 } }), /Sign-in failed/);
  assert.match(errorText({ response: { status: 403 } }), /verify your email/);
  assert.equal(errorText({ response: { status: 403, data: { message: 'You are not in this chat.' } } }), 'You are not in this chat.');
  assert.equal(errorText({ response: { status: 504, data: { message: 'Your SOS may already have been sent.' } } }), 'Your SOS may already have been sent.');
  assert.match(errorText({ response: { status: 502, data: '<html>' } }), /Towinly's side/);
  assert.match(errorText({ response: { status: 503 } }), /Towinly's side/);
  assert.equal(errorText({ response: { status: 400, data: { message: 'Title is required.' } } }), 'Title is required.');
  assert.equal(errorText(new Error('sendMessage needs content')), 'sendMessage needs content');
});

test('a change whose answer got lost is never called a failure', () => {
  const tool = 'towinly_post_help_request';
  assert.match(errorText({ code: 'ECONNABORTED' }, tool, true), /may already have been saved/);
  assert.match(errorText({ response: { status: 504, data: '<html>' } }, tool, true), /may already have been saved/);
  assert.match(errorText({ code: 'ECONNREFUSED' }, tool, true), /could not be reached/);
  assert.match(errorText({ code: 'ECONNABORTED' }, tool, false), /could not be reached/);
  assert.equal(errorText({ response: { status: 400, data: { message: 'Title is required.' } } }, tool, true), 'Title is required.');
});

test('an SOS with no answer never says to try again', () => {
  const sos = 'towinly_send_sos';
  assert.match(errorText({}, sos), /may already have been sent.*call/);
  assert.match(errorText({ response: { status: 504, data: '<html>' } }, sos), /may already have been sent/);
  assert.match(errorText({ response: { status: 503 } }, sos), /call your contacts directly/);
});

test('describeTool appends the safety note and the prose field list only where they exist', () => {
  const by = Object.fromEntries(catalog.map((e) => [e.tool, e]));
  assert.match(describeTool(by.towinly_report_user), /A human reads every report/);
  assert.equal(describeTool(by.towinly_get_my_profile), by.towinly_get_my_profile.description);
  assert.ok(by.towinly_update_helper_profile.argNote, 'fixture: helper profile fields live in prose');
  assert.match(describeTool(by.towinly_update_helper_profile), new RegExp(by.towinly_update_helper_profile.argNote.slice(0, 20)));
});

test('no tool description carries an em dash', () => {
  for (const e of catalog) assert.doesNotMatch(describeTool(e), /—/, e.tool);
});
