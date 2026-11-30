import {
  NodeConnectionTypes,
  NodeOperationError,
  type IDataObject,
  type IExecuteFunctions,
  type ILoadOptionsFunctions,
  type INodeExecutionData,
  type INodeProperties,
  type INodeType,
  type INodeTypeDescription,
} from 'n8n-workflow';
import { campaignOptions, compact, linkziyRequest } from '../shared/request';

const show = (resource: string, operation?: string[]) => ({
  show: { resource: [resource], ...(operation ? { operation } : {}) },
});

const properties: INodeProperties[] = [
  {
    displayName: 'Resource',
    name: 'resource',
    type: 'options',
    noDataExpression: true,
    default: 'campaign',
    options: [
      { name: 'Campaign', value: 'campaign' },
      { name: 'Lead', value: 'prospect' },
    ],
  },
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: show('campaign'),
    default: 'addLead',
    options: [
      { name: 'Add Lead', value: 'addLead', action: 'Add a lead to a campaign' },
      { name: 'Get Many', value: 'getAll', action: 'Get many campaigns' },
      { name: 'Pause', value: 'pause', action: 'Pause a campaign' },
      { name: 'Resume', value: 'resume', action: 'Resume a campaign' },
    ],
  },
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    displayOptions: show('prospect'),
    default: 'find',
    options: [
      { name: 'Find', value: 'find', action: 'Find a lead' },
      { name: 'Update', value: 'update', action: 'Update a lead' },
    ],
  },
  {
    displayName: 'Campaign Name or ID',
    name: 'campaignId',
    type: 'options',
    typeOptions: { loadOptionsMethod: 'getCampaigns' },
    required: true,
    default: '',
    displayOptions: show('campaign', ['addLead', 'pause', 'resume']),
    description:
      'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
  },
  {
    displayName: 'LinkedIn Profile URL',
    name: 'linkedinUrl',
    type: 'string',
    required: true,
    default: '',
    displayOptions: show('campaign', ['addLead']),
    description: 'The lead is added to the campaign. Sends follow its limits and schedule.',
  },
  {
    displayName: 'Lead Fields',
    name: 'leadFields',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: show('campaign', ['addLead']),
    options: [
      { displayName: 'Company', name: 'company', type: 'string', default: '' },
      { displayName: 'Email', name: 'email', type: 'string', default: '', placeholder: 'name@email.com' },
      { displayName: 'First Name', name: 'first_name', type: 'string', default: '' },
      { displayName: 'Job Title', name: 'title', type: 'string', default: '' },
      { displayName: 'Last Name', name: 'last_name', type: 'string', default: '' },
    ],
  },
  {
    displayName: 'Search By',
    name: 'searchBy',
    type: 'options',
    default: 'linkedin_url',
    displayOptions: show('prospect', ['find']),
    options: [
      { name: 'Email', value: 'email' },
      { name: 'LinkedIn Profile URL', value: 'linkedin_url' },
    ],
  },
  {
    displayName: 'Value',
    name: 'searchValue',
    type: 'string',
    required: true,
    default: '',
    displayOptions: show('prospect', ['find']),
  },
  {
    displayName: 'Lead ID',
    name: 'prospectId',
    type: 'string',
    required: true,
    default: '',
    displayOptions: show('prospect', ['update']),
  },
  {
    displayName: 'Changes',
    name: 'changes',
    type: 'collection',
    placeholder: 'Add Field',
    default: {},
    displayOptions: show('prospect', ['update']),
    options: [
      { displayName: 'Company', name: 'company', type: 'string', default: '' },
      { displayName: 'Email', name: 'email', type: 'string', default: '', placeholder: 'name@email.com' },
      { displayName: 'First Name', name: 'first_name', type: 'string', default: '' },
      { displayName: 'Job Title', name: 'title', type: 'string', default: '' },
      { displayName: 'Last Name', name: 'last_name', type: 'string', default: '' },
      { displayName: 'Notes', name: 'notes', type: 'string', default: '' },
      { displayName: 'Phone', name: 'phone', type: 'string', default: '' },
      {
        displayName: 'Status',
        name: 'status',
        type: 'options',
        default: 'INTERESTED',
        options: [
          { name: 'Connected', value: 'CONNECTED' },
          { name: 'Contacted', value: 'CONTACTED' },
          { name: 'Converted', value: 'CONVERTED' },
          { name: 'In Sequence', value: 'IN_SEQUENCE' },
          { name: 'Interested', value: 'INTERESTED' },
          { name: 'Meeting Booked', value: 'MEETING_BOOKED' },
          { name: 'New', value: 'NEW' },
          { name: 'Replied', value: 'REPLIED' },
        ],
      },
      {
        displayName: 'Tags',
        name: 'tags',
        type: 'string',
        default: '',
        description: 'Comma-separated. Replaces the current tags.',
      },
    ],
  },
];

export class Linkziy implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Linkziy',
    name: 'linkziy',
    icon: { light: 'file:linkziy.svg', dark: 'file:linkziy.dark.svg' },
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: 'Manage Linkziy campaigns and leads',
    defaults: { name: 'Linkziy' },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [{ name: 'linkziyApi', required: true }],
    properties,
  };

  methods = {
    loadOptions: {
      async getCampaigns(this: ILoadOptionsFunctions) {
        return campaignOptions(this);
      },
    },
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const out: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const resource = this.getNodeParameter('resource', i) as string;
        const operation = this.getNodeParameter('operation', i) as string;
        let result: unknown;

        if (resource === 'campaign') {
          if (operation === 'getAll') {
            const page = await linkziyRequest(this, 'GET', '/campaigns', undefined, { limit: 100 });
            result = page.data;
          } else {
            const id = encodeURIComponent(this.getNodeParameter('campaignId', i) as string);
            if (operation === 'addLead') {
              const lead = compact({
                linkedin_url: this.getNodeParameter('linkedinUrl', i) as string,
                ...(this.getNodeParameter('leadFields', i) as IDataObject),
              });
              result = await linkziyRequest(this, 'POST', `/campaigns/${id}/prospects`, {
                prospects: [lead],
              });
            } else {
              result = await linkziyRequest(this, 'POST', `/campaigns/${id}/${operation}`);
            }
          }
        } else if (operation === 'find') {
          const by = this.getNodeParameter('searchBy', i) as string;
          const page = await linkziyRequest(this, 'GET', '/prospects', undefined, {
            [by]: this.getNodeParameter('searchValue', i) as string,
          });
          result = page.data;
        } else {
          const id = encodeURIComponent(this.getNodeParameter('prospectId', i) as string);
          const changes = compact(this.getNodeParameter('changes', i) as IDataObject);
          if (typeof changes.tags === 'string') {
            changes.tags = changes.tags.split(',').map((t) => t.trim()).filter(Boolean);
          }
          result = await linkziyRequest(this, 'PATCH', `/prospects/${id}`, changes);
        }

        for (const json of ([] as IDataObject[]).concat(result as IDataObject[])) {
          out.push({ json, pairedItem: { item: i } });
        }
      } catch (error) {
        if (!this.continueOnFail()) {
          throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
        }
        out.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
      }
    }
    return [out];
  }
}
