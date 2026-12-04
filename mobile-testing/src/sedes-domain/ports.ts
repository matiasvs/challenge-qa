import { Branch, Coordinates } from './models';

export interface BranchRepositoryPort {
  listAll(): Branch[];
  getById(branchId: number): Branch | null;
}

export interface LocationProviderPort {
  getUserCoordinates(): Coordinates | null;
}

