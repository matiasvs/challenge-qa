import { APIRequestContext, request } from 'playwright';
import * as allure from 'allure-js-commons';
import { DUMMYJSON_BASE_URL, REQUEST_TIMEOUT_MS } from './config';
import { ApiResponseEnvelope } from './types';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  readonly headers?: Readonly<Record<string, string>>;
  readonly params?: Readonly<Record<string, string | number>>;
  readonly data?: unknown;
  readonly attachTitle?: string;
}

function maskSensitivePayload(payload: unknown): string {
  const serialized = JSON.stringify(payload);
  return serialized
    .replace(/"password"\s*:\s*"[^"]*"/gi, '"password":"********"')
    .replace(/"refreshToken"\s*:\s*"([^"]{12})[^"]*"/gi, '"refreshToken":"$1..."');
}

function maskSensitiveHeaderValue(key: string, value: string): string {
  if (/authorization/i.test(key)) {
    return value.length > 24 ? `${value.slice(0, 24)}...` : value;
  }
  return value;
}

function buildCurlCommand(
  method: HttpMethod,
  fullUrl: string,
  headers: Readonly<Record<string, string>>,
  data?: unknown,
): string {
  const parts: string[] = [`curl -X ${method} '${fullUrl}'`];
  for (const [key, value] of Object.entries(headers)) {
    parts.push(`-H '${key}: ${maskSensitiveHeaderValue(key, value)}'`);
  }
  if (data !== undefined) {
    parts.push(`-d '${maskSensitivePayload(data)}'`);
  }
  return parts.join(' ');
}

export class DummyJsonApiClient {
  private readonly context: APIRequestContext;
  private readonly baseUrl: string;

  private constructor(context: APIRequestContext, baseUrl: string) {
    this.context = context;
    this.baseUrl = baseUrl;
  }

  static async create(baseUrl = DUMMYJSON_BASE_URL): Promise<DummyJsonApiClient> {
    const context = await request.newContext({
      baseURL: baseUrl,
      extraHTTPHeaders: {
        Accept: 'application/json',
      },
    });
    return new DummyJsonApiClient(context, baseUrl);
  }

  async dispose(): Promise<void> {
    await this.context.dispose();
  }

  async send<T>(
    method: HttpMethod,
    endpointPath: string,
    options: RequestOptions = {},
  ): Promise<ApiResponseEnvelope<T>> {
    const cleanPath = endpointPath.startsWith('/')
      ? endpointPath
      : `/${endpointPath}`;
    const urlObj = new URL(`${this.baseUrl}${cleanPath}`);

    if (options.params) {
      for (const [key, value] of Object.entries(options.params)) {
        urlObj.searchParams.set(key, String(value));
      }
    }

    const requestHeaders: Record<string, string> = {
      Accept: 'application/json',
      ...(options.data !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers ?? {}),
    };

    const fullUrl = urlObj.toString();
    const curl = buildCurlCommand(method, fullUrl, requestHeaders, options.data);

    const startedAt = Date.now();
    const response = await this.context.fetch(fullUrl, {
      method,
      headers: requestHeaders,
      data: options.data,
      timeout: REQUEST_TIMEOUT_MS,
    });
    const elapsedMs = Date.now() - startedAt;

    const status = response.status();
    const contentType = response.headers()['content-type'] ?? '';
    const body = (await response.json()) as T;

    const attachmentLabel =
      options.attachTitle ?? `${method} ${cleanPath} (HTTP ${status})`;

    try {
      await allure.attachment(
        attachmentLabel,
        JSON.stringify(
          {
            request: {
              method,
              url: fullUrl,
              curl,
              params: options.params ?? null,
            },
            response: {
              status,
              contentType,
              elapsedMs,
              body,
            },
          },
          null,
          2,
        ),
        'application/json',
      );
    } catch {
      // Ignore attachment errors outside Allure runtime
    }

    return {
      method,
      url: fullUrl,
      status,
      contentType,
      elapsedMs,
      curl,
      body,
    };
  }
}

