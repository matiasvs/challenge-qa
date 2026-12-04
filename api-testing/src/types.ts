export interface ApiResponseEnvelope<T> {
  readonly method: string;
  readonly url: string;
  readonly status: number;
  readonly contentType: string;
  readonly elapsedMs: number;
  readonly curl: string;
  readonly body: T;
}

export interface DummyUserSeed {
  readonly id: number;
  readonly username: string;
  readonly password: string;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
}

export interface DummyUsersListResponse {
  readonly users: readonly DummyUserSeed[];
  readonly total: number;
  readonly skip: number;
  readonly limit: number;
}

export interface DummyLoginResponse {
  readonly id: number;
  readonly username: string;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly gender: string;
  readonly image: string;
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly password?: string;
}

export interface DummyAuthMeResponse {
  readonly id: number;
  readonly username: string;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly role?: string;
  readonly password?: string;
}

export interface DummyRefreshResponse {
  readonly accessToken: string;
  readonly refreshToken: string;
}

export interface DummyErrorResponse {
  readonly message: string;
}

export interface DummyProduct {
  readonly id: number;
  readonly title: string;
  readonly description?: string;
  readonly category: string;
  readonly price: number;
  readonly stock?: number;
  readonly rating?: number;
  readonly brand?: string;
}

export interface DummyProductsListResponse {
  readonly products: readonly DummyProduct[];
  readonly total: number;
  readonly skip: number;
  readonly limit: number;
}

export interface DummyCreatedProductResponse {
  readonly id: number;
  readonly title: string;
  readonly price: number;
  readonly category: string;
  readonly brand?: string;
}

export interface DummyDeletedProductResponse extends DummyProduct {
  readonly isDeleted: boolean;
  readonly deletedOn: string;
}

