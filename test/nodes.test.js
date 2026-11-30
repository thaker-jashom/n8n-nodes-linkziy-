'use strict';

// Runs the built nodes with a fake n8n context.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { isFromLinkziy } = require('../dist/nodes/shared/signature');
const { Linkziy } = require('../dist/nodes/Linkziy/Linkziy.node');
const { LinkziyTrigger } = require('../dist/nodes/LinkziyTrigger/LinkziyTrigger.node');

const secret = `whsec_${Buffer.from('a-secret-of-thirty-two-bytes!!!!').toString('base64')}`;
const sign = (id, timestamp, body) =>
  `v1,${createHmac('sha256', Buffer.from(secret.slice(6), 'base64'))
    .update(`${id}.${timestamp}.${body}`)
    .digest('base64')}`;

test('accepts a signed request and refuses a changed or old one', () => {
  const body = '{"id":"evt_1"}';
  const headers = {
    'webhook-id': 'evt_1',
    'webhook-timestamp': '1000',
    'webhook-signature': `v1,bad ${sign('evt_1', 1000, body)}`,
  };
  assert.equal(isFromLinkziy(secret, headers, Buffer.from(body), 1010), true);
  assert.equal(isFromLinkziy(secret, headers, Buffer.from('{"id":"evt_2"}'), 1010), false);
  assert.equal(isFromLinkziy(secret, headers, Buffer.from(body), 1000 + 301), false);
  assert.equal(isFromLinkziy(secret, {}, Buffer.from(body), 1000), false);
});

const context = (parameters, answers) => {
  const calls = [];
  const staticData = {};
  return {
    calls,
    staticData,
    getInputData: () => [{ json: {} }],
    getNodeParameter: (name, _i, fallback) => parameters[name] ?? fallback,
    getCredentials: async () => ({ baseUrl: 'https://x.test/api/v1/' }),
    getNodeWebhookUrl: () => 'https://n8n.test/webhook/1',
    getWorkflow: () => ({ name: 'Replies to CRM' }),
    getWorkflowStaticData: () => staticData,
    continueOnFail: () => false,
    getNode: () => ({ name: 'Linkziy' }),
    helpers: {
      httpRequestWithAuthentication: async function (_credential, options) {
        calls.push(options);
        return answers.shift();
      },
    },
  };
};

test('adds a lead, leaving empty fields out', async () => {
  const ctx = context(
    {
      resource: 'campaign',
      operation: 'addLead',
      campaignId: 'c1',
      linkedinUrl: 'https://linkedin.com/in/a',
      leadFields: { company: '', first_name: 'Ann' },
    },
    [{ enrolled: 1 }],
  );
  const [out] = await new Linkziy().execute.call(ctx);
  assert.deepEqual(out[0].json, { enrolled: 1 });
  assert.equal(ctx.calls[0].url, 'https://x.test/api/v1/campaigns/c1/prospects');
  assert.deepEqual(ctx.calls[0].body, {
    prospects: [{ linkedin_url: 'https://linkedin.com/in/a', first_name: 'Ann' }],
  });
});

test('subscribes with the chosen events and keeps the secret', async () => {
  const ctx = context(
    {
      events: ['message.reply_received'],
      campaigns: [],
      includeMessageText: false,
      includeContactInfo: false,
    },
    [{ id: 'w1', secret }, undefined],
  );
  const hooks = new LinkziyTrigger().webhookMethods.default;
  assert.equal(await hooks.create.call(ctx), true);
  assert.equal(ctx.calls[0].body.source, 'n8n');
  assert.deepEqual(ctx.staticData, { endpointId: 'w1', secret });
  assert.equal(await hooks.delete.call(ctx), true);
  assert.equal(ctx.calls[1].method, 'DELETE');
  assert.deepEqual(ctx.staticData, {});
});
