import type {
  IDataObject,
  IHookFunctions,
  IExecuteFunctions,
  IHttpRequestMethods,
  ILoadOptionsFunctions,
  INodePropertyOptions,
} from 'n8n-workflow';

type Context = IExecuteFunctions | IHookFunctions | ILoadOptionsFunctions;

export async function linkziyRequest(
  context: Context,
  method: IHttpRequestMethods,
  path: string,
  body?: IDataObject,
  qs?: IDataObject,
): Promise<IDataObject> {
  const credentials = await context.getCredentials('linkziyApi');
  const baseUrl = String(credentials.baseUrl).replace(/\/+$/, '');
  return context.helpers.httpRequestWithAuthentication.call(context, 'linkziyApi', {
    method,
    url: `${baseUrl}${path}`,
    body,
    qs,
    json: true,
  });
}

export async function campaignOptions(
  context: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
  const page = await linkziyRequest(context, 'GET', '/campaigns', undefined, { limit: 100 });
  return (page.data as Array<{ id: string; name: string }>).map((c) => ({
    name: c.name,
    value: c.id,
  }));
}

/** Drops fields the user left empty, so they are not sent as blank values. */
export function compact(object: IDataObject): IDataObject {
  return Object.fromEntries(
    Object.entries(object).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  );
}
