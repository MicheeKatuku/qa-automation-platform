import type { APIRequestContext } from '@playwright/test';
import type { EvidenceCollector } from '../reporting/evidence';
import { maskDeep, maskHeaders } from '../security/masking';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';
export type QueryValue = string | number | boolean | undefined;

export interface ApiRequestOptions {
  query?: Record<string, QueryValue>;
  /** Corps JSON (Content-Type: application/json ajouté automatiquement). */
  json?: unknown;
  /** Corps brut, pour les cas volontairement mal formés (texte, JSON invalide…). */
  body?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface ApiResponse<T = unknown> {
  readonly method: HttpMethod;
  readonly url: string;
  readonly status: number;
  readonly ok: boolean;
  readonly headers: Record<string, string>;
  readonly body: T;
  readonly text: string;
  readonly durationMs: number;
}

export interface ApiClientConfig {
  /** Nom lisible du service, affiché dans les pièces jointes (ex. « Practice API »). */
  name: string;
  baseURL: string;
  headers?: Record<string, string>;
}

function buildUrl(baseURL: string, path: string, query?: Record<string, QueryValue>): string {
  const url = new URL(path, baseURL.endsWith('/') ? baseURL : `${baseURL}/`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

function parseBody(text: string, contentType: string | undefined): unknown {
  if (!text) return undefined;
  if (contentType?.includes('json')) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text;
}

/**
 * Client HTTP générique, bâti sur l'APIRequestContext de Playwright.
 *
 * Il ne lève jamais d'exception sur un statut 4xx/5xx : le test décide de ce qui est attendu
 * (un 401 est souvent le résultat recherché). Chaque échange est joint au rapport, en-têtes et
 * champs sensibles masqués, avec sa durée.
 */
export class ApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly evidence: EvidenceCollector,
    private readonly config: ApiClientConfig,
  ) {}

  get baseURL(): string {
    return this.config.baseURL;
  }

  /** Nouveau client partageant le même contexte, avec des en-têtes additionnels. */
  withHeaders(headers: Record<string, string>): ApiClient {
    return new ApiClient(this.request, this.evidence, {
      ...this.config,
      headers: { ...this.config.headers, ...headers },
    });
  }

  withBearer(token: string): ApiClient {
    return this.withHeaders({ Authorization: `Bearer ${token}` });
  }

  get<T = unknown>(path: string, options?: ApiRequestOptions): Promise<ApiResponse<T>> {
    return this.send<T>('GET', path, options);
  }

  post<T = unknown>(path: string, options?: ApiRequestOptions): Promise<ApiResponse<T>> {
    return this.send<T>('POST', path, options);
  }

  put<T = unknown>(path: string, options?: ApiRequestOptions): Promise<ApiResponse<T>> {
    return this.send<T>('PUT', path, options);
  }

  patch<T = unknown>(path: string, options?: ApiRequestOptions): Promise<ApiResponse<T>> {
    return this.send<T>('PATCH', path, options);
  }

  delete<T = unknown>(path: string, options?: ApiRequestOptions): Promise<ApiResponse<T>> {
    return this.send<T>('DELETE', path, options);
  }

  async send<T = unknown>(method: HttpMethod, path: string, options: ApiRequestOptions = {}): Promise<ApiResponse<T>> {
    const url = buildUrl(this.config.baseURL, path, options.query);
    const headers: Record<string, string> = { ...this.config.headers, ...options.headers };
    const started = performance.now();
    const response = await this.request.fetch(url, {
      method,
      headers,
      ...(options.json !== undefined ? { data: options.json } : {}),
      /* Corps brut envoyé octet pour octet. Une chaîne passée telle quelle avec un Content-Type JSON
         serait ré-encodée par Playwright (JSON.stringify) si elle n'est pas du JSON valide :
         impossible alors de tester le refus d'un JSON mal formé. */
      ...(options.body !== undefined ? { data: Buffer.from(options.body, 'utf8') } : {}),
      ...(options.timeoutMs !== undefined ? { timeout: options.timeoutMs } : {}),
      failOnStatusCode: false,
      maxRedirects: 0,
    });
    const durationMs = Math.round(performance.now() - started);
    const text = await response.text();
    const responseHeaders = response.headers();
    const result: ApiResponse<T> = {
      method,
      url,
      status: response.status(),
      ok: response.ok(),
      headers: responseHeaders,
      body: parseBody(text, responseHeaders['content-type']) as T,
      text,
      durationMs,
    };

    const shortPath = url.replace(this.config.baseURL.replace(/\/$/, ''), '');
    await this.evidence.json(`${this.config.name} · ${method} ${shortPath} → ${result.status} (${durationMs} ms)`, {
      request: {
        method,
        url,
        headers: maskHeaders(headers),
        body: maskDeep(options.json ?? options.body),
      },
      response: {
        status: result.status,
        durationMs,
        headers: maskHeaders(responseHeaders),
        body: maskDeep(result.body),
      },
    });
    return result;
  }
}

/** Fabrique de clients API pour le test courant (un client par service ou par identité). */
export class ApiClientFactory {
  constructor(
    private readonly request: APIRequestContext,
    private readonly evidence: EvidenceCollector,
  ) {}

  create(config: ApiClientConfig): ApiClient {
    return new ApiClient(this.request, this.evidence, config);
  }
}
