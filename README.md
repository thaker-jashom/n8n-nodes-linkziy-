# n8n-nodes-linkziy

n8n community nodes for [Linkziy](https://linkziy.com).

- **Linkziy Trigger**: starts a workflow on replies, accepted requests, campaign and sender
  account changes. It subscribes and unsubscribes a webhook for you and checks each request's
  signature.
- **Linkziy**: add a lead to a campaign, list, pause and resume campaigns, find and update leads.

## Credentials

In Linkziy open **Settings → API keys**, make a key with **Automation tools** access, and paste
it into a **Linkziy API** credential.

## Install

In n8n open **Settings → Community nodes → Install** and enter `n8n-nodes-linkziy`.

## Compatibility

Needs n8n with community nodes enabled. The node talks to the Linkziy public API at
`https://app.linkziy.com/api/v1` and needs no other service.

## Develop

```bash
npm install --ignore-scripts
npm run lint
npm test
```

## Publish

n8n verifies only packages published from GitHub Actions with npm provenance. Add an `NPM_TOKEN`
secret to this repository, create a GitHub release, and `.github/workflows/publish.yml` lints,
tests and publishes it. Then run `npx @n8n/scan-community-package n8n-nodes-linkziy` and submit
the package in the n8n Creator Portal.

## Resources

- [Linkziy API reference](https://app.linkziy.com/api/v1/openapi.json)
- [n8n community nodes](https://docs.n8n.io/integrations/community-nodes/installation/)

## License

[MIT](LICENSE)

Without the package, the generic route works today: an n8n **Webhook** node pasted into Linkziy
as a webhook URL, and an **HTTP Request** node with `Authorization: Bearer <key>`.
