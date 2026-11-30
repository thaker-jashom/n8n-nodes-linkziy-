import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class LinkziyApi implements ICredentialType {
  name = 'linkziyApi';
  displayName = 'Linkziy API';
  documentationUrl = 'https://app.linkziy.com/api/v1/openapi.json';
  icon = { light: 'file:linkziy.svg', dark: 'file:linkziy.dark.svg' } as const;

  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      description:
        'In Linkziy open Settings → API keys and make a key with Automation tools access',
    },
    {
      displayName: 'API URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://app.linkziy.com/api/v1',
      required: true,
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: { headers: { Authorization: '=Bearer {{$credentials.apiKey}}' } },
  };

  test: ICredentialTestRequest = {
    request: { baseURL: '={{$credentials.baseUrl}}', url: '/me' },
  };
}
