import {
  NodeConnectionTypes,
  type IDataObject,
  type IHookFunctions,
  type ILoadOptionsFunctions,
  type INodeType,
  type INodeTypeDescription,
  type IWebhookFunctions,
  type IWebhookResponseData,
} from 'n8n-workflow';
import { campaignOptions, linkziyRequest } from '../shared/request';
import { isFromLinkziy } from '../shared/signature';

export class LinkziyTrigger implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Linkziy Trigger',
    name: 'linkziyTrigger',
    icon: { light: 'file:linkziy.svg', dark: 'file:linkziy.dark.svg' },
    group: ['trigger'],
    version: 1,
    description: 'Starts a workflow when something happens in Linkziy',
    subtitle: '={{$parameter["events"].length + " event(s)"}}',
    defaults: { name: 'Linkziy Trigger' },
    inputs: [],
    outputs: [NodeConnectionTypes.Main],
    credentials: [{ name: 'linkziyApi', required: true }],
    webhooks: [
      { name: 'default', httpMethod: 'POST', responseMode: 'onReceived', path: 'webhook' },
    ],
    properties: [
      {
        displayName: 'Events',
        name: 'events',
        type: 'multiOptions',
        required: true,
        default: ['message.reply_received'],
        options: [
          { name: 'Campaign Completed', value: 'campaign.completed' },
          { name: 'Campaign Paused', value: 'campaign.paused' },
          { name: 'Campaign Resumed', value: 'campaign.resumed' },
          { name: 'Campaign Started', value: 'campaign.started' },
          { name: 'Connection Request Accepted', value: 'connection_request.accepted' },
          { name: 'Connection Request Failed', value: 'connection_request.failed' },
          { name: 'Connection Request Sent', value: 'connection_request.sent' },
          { name: 'Connection Request Withdrawn', value: 'connection_request.withdrawn' },
          { name: 'Email Bounced', value: 'email.bounced' },
          { name: 'Email Reply Received', value: 'email.reply_received' },
          { name: 'Email Sent', value: 'email.sent' },
          { name: 'Every LinkedIn Reply', value: 'message.every_reply_received' },
          { name: 'Lead Added to Campaign', value: 'prospect.enrolled' },
          { name: 'Lead Finished Campaign', value: 'prospect.sequence_completed' },
          { name: 'Lead Followed', value: 'prospect.followed' },
          { name: 'Lead Post Liked', value: 'prospect.post_liked' },
          { name: 'Lead Profile Visited', value: 'prospect.profile_visited' },
          { name: 'Lead Status Changed', value: 'prospect.status_changed' },
          { name: 'Lead Tagged', value: 'prospect.tagged' },
          { name: 'LinkedIn First Reply Received', value: 'message.reply_received' },
          { name: 'Message Failed', value: 'message.failed' },
          { name: 'Message Sent', value: 'message.sent' },
          { name: 'Sender Account Invite Limit Reached', value: 'account.invite_limit_reached' },
          { name: 'Sender Account Status Changed', value: 'account.status_changed' },
        ],
      },
      {
        displayName: 'Campaign Names or IDs',
        name: 'campaigns',
        type: 'multiOptions',
        typeOptions: { loadOptionsMethod: 'getCampaigns' },
        default: [],
        description:
          'Leave empty for every campaign. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
      },
      {
        displayName: 'Include Message Text',
        name: 'includeMessageText',
        type: 'boolean',
        default: false,
        description: 'Whether replies and sent messages arrive with their wording',
      },
      {
        displayName: 'Include Email and Phone',
        name: 'includeContactInfo',
        type: 'boolean',
        default: false,
        description: 'Whether contact details of the lead are sent',
      },
    ],
  };

  methods = {
    loadOptions: {
      async getCampaigns(this: ILoadOptionsFunctions) {
        return campaignOptions(this);
      },
    },
  };

  webhookMethods = {
    default: {
      async checkExists(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData('node');
        if (!data.endpointId) return false;
        const page = await linkziyRequest(this, 'GET', '/webhook-endpoints');
        const url = this.getNodeWebhookUrl('default');
        return (page.data as IDataObject[]).some(
          (e) => e.id === data.endpointId && e.url === url && e.status === 'active',
        );
      },

      async create(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData('node');
        const endpoint = await linkziyRequest(this, 'POST', '/webhook-endpoints', {
          target_url: this.getNodeWebhookUrl('default') as string,
          event_types: this.getNodeParameter('events') as string[],
          campaign_ids: this.getNodeParameter('campaigns', []) as string[],
          include_message_text: this.getNodeParameter('includeMessageText') as boolean,
          include_contact_info: this.getNodeParameter('includeContactInfo') as boolean,
          source: 'n8n',
          description: `n8n: ${this.getWorkflow().name ?? 'workflow'}`.slice(0, 200),
        });
        data.endpointId = endpoint.id;
        data.secret = endpoint.secret;
        return true;
      },

      async delete(this: IHookFunctions): Promise<boolean> {
        const data = this.getWorkflowStaticData('node');
        if (data.endpointId) {
          try {
            await linkziyRequest(this, 'DELETE', `/webhook-endpoints/${data.endpointId}`);
          } catch (error) {
            // Already deleted in Linkziy is fine; anything else keeps the id for a retry.
            const status = Number((error as { httpCode?: string }).httpCode);
            if (status !== 404) return false;
          }
        }
        delete data.endpointId;
        delete data.secret;
        return true;
      },
    },
  };

  async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
    const data = this.getWorkflowStaticData('node');
    const request = this.getRequestObject();
    const raw = (request as unknown as { rawBody?: Buffer }).rawBody;
    if (
      !data.secret ||
      !raw ||
      !isFromLinkziy(String(data.secret), this.getHeaderData(), raw)
    ) {
      this.getResponseObject().status(401).send('Invalid signature');
      return { noWebhookResponse: true };
    }
    return { workflowData: [this.helpers.returnJsonArray(this.getBodyData())] };
  }
}
