import type { ApiClient, ApiResponse, HttpMethod, QueryValue } from '@qa/core';
import type { LoginResponse, Order, Product, ProductInput, ProductPage } from './schemas';

export interface Credentials {
  username: string;
  password: string;
}

export interface OrderLine {
  productId: number;
  quantity: number;
}

/**
 * « API Object » de la Practice API : l'équivalent d'un Page Object côté service.
 * Les tests parlent métier (login, placeOrder…) ; les chemins, verbes et en-têtes restent ici.
 * Aucune assertion : chaque méthode renvoie la réponse brute, le test décide de ce qui est attendu.
 */
export class PracticeApi {
  constructor(private readonly client: ApiClient) {}

  get baseURL(): string {
    return this.client.baseURL;
  }

  /** Même API, authentifiée avec ce jeton (en-tête Authorization: Bearer). */
  withToken(token: string): PracticeApi {
    return new PracticeApi(this.client.withBearer(token));
  }

  health(): Promise<ApiResponse> {
    return this.client.get('/api/health');
  }

  reset(): Promise<ApiResponse> {
    return this.client.post('/api/reset');
  }

  login(credentials: Partial<Credentials>): Promise<ApiResponse<LoginResponse>> {
    return this.client.post<LoginResponse>('/api/auth/login', { json: credentials });
  }

  /** Corps brut : pour vérifier le refus d'un corps non JSON ou mal formé. */
  loginWithRawBody(body: string, contentType: string): Promise<ApiResponse> {
    return this.client.post('/api/auth/login', { body, headers: { 'Content-Type': contentType } });
  }

  /** Se connecte et renvoie l'API authentifiée ; échoue immédiatement si la connexion est refusée. */
  async signIn(credentials: Credentials): Promise<PracticeApi> {
    const response = await this.login(credentials);
    if (response.status !== 200) {
      throw new Error(`Connexion « ${credentials.username} » refusée : HTTP ${response.status} ${response.text}`);
    }
    return this.withToken(response.body.token);
  }

  me(): Promise<ApiResponse> {
    return this.client.get('/api/auth/me');
  }

  listProducts(query: Record<string, QueryValue> = {}): Promise<ApiResponse<ProductPage>> {
    return this.client.get<ProductPage>('/api/products', { query });
  }

  getProduct(id: number): Promise<ApiResponse<Product>> {
    return this.client.get<Product>(`/api/products/${id}`);
  }

  createProduct(product: ProductInput): Promise<ApiResponse<Product>> {
    return this.client.post<Product>('/api/products', { json: product });
  }

  listUsers(): Promise<ApiResponse> {
    return this.client.get('/api/users');
  }

  placeOrder(items: OrderLine[], idempotencyKey?: string): Promise<ApiResponse<Order>> {
    return this.client.post<Order>('/api/orders', {
      json: { items },
      ...(idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : {}),
    });
  }

  getOrder(id: number): Promise<ApiResponse<Order>> {
    return this.client.get<Order>(`/api/orders/${id}`);
  }

  /** Appel générique, pour les matrices de droits pilotées par les données (méthode + chemin). */
  raw(method: HttpMethod, path: string): Promise<ApiResponse> {
    return this.client.send(method, path);
  }

  listOrders(status?: Order['status']): Promise<ApiResponse<{ data: Order[]; total: number }>> {
    return this.client.get('/api/orders', { query: { status } });
  }
}
