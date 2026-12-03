# n8n-nodes-linkziy

n8n community nodes for [Linkziy](https://linkziy.com), a LinkedIn outreach tool.

- **Linkziy Trigger** starts a workflow when something happens in Linkziy: a lead replies, accepts
  a connection request, changes status or is tagged; a campaign starts, pauses or finishes; a
  send fails; a sender account needs attention. It creates and removes the Linkziy webhook for
  you and checks the signature of every request.
- **Linkziy** adds a lead to a campaign, lists, pauses and resumes campaigns, and finds and
  updates leads.

## Install

In n8n open **Settings → Community nodes → Install** and enter `n8n-nodes-linkziy`.

## Credentials

1. In Linkziy open **Settings → API keys** and create a key with **Automation tools** access.
   Linkziy emails you a 6-digit code to confirm it.
2. In n8n create a **Linkziy API** credential and paste the key. **Test** calls `GET /me`.

## Usage

### Example 1: add a lead to a campaign

Add people from a form, a sheet or a CRM to a running Linkziy campaign.

1. Add a **Linkziy** node after the node that has the person's details.
2. Set **Resource** to **Campaign** and **Operation** to **Add Lead**.
3. Fill in:

   | Parameter | Example |
   |---|---|
   | Campaign Name or ID | pick **DACH founders** from the list |
   | LinkedIn Profile URL | `{{ $json.linkedin }}` |
   | Lead Fields → First Name | `{{ $json.first_name }}` |
   | Lead Fields → Company | `{{ $json.company }}` |

4. Run the node. The lead is created if it is new and joins the campaign, which then sends to it
   on its own schedule and limits. Output:

   ```json
   {
     "campaign_id": "1db93c7a-f4b7-40a1-8aab-16fa06cc9c4e",
     "enrolled": 1,
     "already_enrolled": 0,
     "created": 1,
     "prospect_ids": ["3d420ed8-4e65-4971-a82d-e0cad19abd2e"],
     "skipped": []
   }
   ```

   A lead that cannot be added is listed in `skipped` with a reason, for example
   `invalid_linkedin_url` or `plan_limit`, and the rest of the batch still goes through.

### Example 2: post new LinkedIn replies to Slack

1. Add a **Linkziy Trigger** node.
2. Set **Events** to **LinkedIn First Reply Received**. Leave **Campaign Names or IDs** empty for
   every campaign, and turn on **Include Message Text** to receive the wording.
3. Add a **Slack** node with the text
   `{{ $json.data.prospect.first_name }} replied: {{ $json.data.message.text }}`.
4. Activate the workflow. The trigger registers its webhook in Linkziy; deactivating removes it.

Each event arrives as one item:

```json
{
  "id": "evt_0f1e2d3c4b5a69788796a5b4c3d2e1f0",
  "type": "message.reply_received",
  "api_version": "2026-11-25",
  "occurred_at": "2026-11-25T10:12:41.000Z",
  "created_at": "2026-11-25T10:12:56.000Z",
  "workspace_id": "61e8a221-d3c2-436e-a7b0-9e8f74ba5237",
  "data": {
    "prospect": {
      "id": "3d420ed8-4e65-4971-a82d-e0cad19abd2e",
      "first_name": "Anna",
      "last_name": "Weber",
      "linkedin_url": "https://www.linkedin.com/in/annaweber",
      "company": "Acme GmbH",
      "title": "Head of Sales",
      "status": "REPLIED",
      "tags": ["dach"]
    },
    "campaign": { "id": "1db93c7a-f4b7-40a1-8aab-16fa06cc9c4e", "name": "DACH founders" },
    "sender_account": { "id": "a27d1022-da16-417a-8dcd-07d954505a7d", "name": "Jay Patel" },
    "is_first_reply": true,
    "message": { "id": "msg_204", "text": "Sounds interesting", "sent_at": "2026-11-25T10:12:41.000Z" }
  }
}
```

Every event has the same envelope. `data` carries `sender_account` (or `null`), and lead events
also carry `prospect` and `campaign`. Email and phone are sent only when **Include Email and
Phone** is on.

### Example 3: mark a lead as interested after a reply

Continue Example 2 with a **Linkziy** node: **Resource** **Lead**, **Operation** **Update**,
**Lead ID** `{{ $json.data.prospect.id }}`, and **Changes → Status** **Interested**. To look a
lead up first, use **Lead → Find** with **Search By** **LinkedIn Profile URL** or **Email**.

### Trigger events

| Group | Events |
|---|---|
| Replies and messages | LinkedIn First Reply Received, Every LinkedIn Reply, Message Sent, Message Failed, Email Sent, Email Reply Received, Email Bounced |
| Connections | Connection Request Sent, Accepted, Failed, Withdrawn |
| Leads | Lead Added to Campaign, Lead Finished Campaign, Lead Status Changed, Lead Tagged, Lead Profile Visited, Lead Followed, Lead Post Liked |
| Campaigns | Campaign Started, Paused, Resumed, Completed |
| Sender accounts | Sender Account Status Changed, Sender Account Invite Limit Reached |

## Compatibility

Needs n8n with community nodes enabled. The nodes call the Linkziy public API at
`https://app.linkziy.com/api/v1` and need no other service.

## Resources

- [Linkziy API reference (OpenAPI)](https://app.linkziy.com/api/v1/openapi.json)
- [n8n community nodes](https://docs.n8n.io/integrations/community-nodes/installation/)

## Develop

```bash
npm install --ignore-scripts
npm run lint
npm test
```

Releases are published from GitHub Actions with npm provenance when a GitHub release is created.

## License

[MIT](LICENSE)
