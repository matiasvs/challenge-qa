import { Branch, Coordinates, MembershipTier } from './models';
import { BranchRepositoryPort, LocationProviderPort } from './ports';

export enum LocationPermissionState {
  GRANTED = 'GRANTED',
  DENIED = 'DENIED',
  SERVICE_DISABLED = 'SERVICE_DISABLED',
}

export class DeviceLocationProvider implements LocationProviderPort {
  constructor(
    private readonly permissionState: LocationPermissionState,
    private readonly currentCoordinates: Coordinates | null = null,
  ) {}

  getUserCoordinates(): Coordinates | null {
    if (this.permissionState !== LocationPermissionState.GRANTED) {
      return null;
    }
    return this.currentCoordinates;
  }
}

export class InMemoryBranchRepository implements BranchRepositoryPort {
  private readonly branches: ReadonlyMap<number, Branch>;

  constructor(branches?: readonly Branch[]) {
    const seed = branches ?? InMemoryBranchRepository.defaultSportClubCatalog();
    this.branches = new Map(seed.map((branch) => [branch.id, branch]));
  }

  listAll(): Branch[] {
    return Array.from(this.branches.values());
  }

  getById(branchId: number): Branch | null {
    return this.branches.get(branchId) ?? null;
  }

  static defaultSportClubCatalog(): Branch[] {
    return [
      new Branch({
        id: 1,
        name: 'SportClub Tucumán',
        address: '24 de Septiembre 757 Paseo Comercial Vía 24',
        province: 'Tucumán',
        minTier: MembershipTier.PLUS,
        coordinates: new Coordinates(-26.8304, -65.2038),
        activities: ['Musculación', 'Fitness', 'Indoor Cycle'],
        services: ['Vestuarios', 'Lockers'],
      }),
      new Branch({
        id: 2,
        name: 'SportClub Pehuenes Bariloche',
        address: 'Pintores Argentinos 250',
        province: 'Río Negro',
        minTier: MembershipTier.TOTAL,
        coordinates: new Coordinates(-41.1335, -71.3103),
        activities: ['Natación', 'Fitness', 'Tenis'],
        services: ['Pileta Climatizada', 'Estacionamiento'],
      }),
      new Branch({
        id: 3,
        name: 'SportClub Hípico Alemán',
        address: 'Av Cnel Manuel Dorrego 4045',
        province: 'Capital Federal',
        minTier: MembershipTier.TOTAL,
        coordinates: new Coordinates(-34.5681, -58.4239),
        activities: ['Fitness', 'Funcional', 'Tenis'],
        services: ['Vestuarios', 'Estacionamiento'],
      }),
      new Branch({
        id: 168,
        name: 'Familia SportClub Urban Six Palermo',
        address: 'Humbodlt 1981',
        province: 'Capital Federal',
        minTier: MembershipTier.TOTAL,
        coordinates: new Coordinates(-34.5818, -58.4362),
        activities: ['Fitness', 'Funcional'],
        services: ['Vestuarios', 'Duchas'],
      }),
      new Branch({
        id: 210,
        name: 'SportClub Alcorta Elite',
        address: 'Jerónimo Salguero 3172',
        province: 'Capital Federal',
        minTier: MembershipTier.ELITE,
        coordinates: new Coordinates(-34.5771, -58.4036),
        activities: ['Fitness', 'Natación', 'Spa'],
        services: ['Pileta Climatizada', 'Sauna', 'Toallas'],
      }),
      new Branch({
        id: 305,
        name: 'SportClub Express Microcentro',
        address: 'Florida 537',
        province: 'Capital Federal',
        minTier: MembershipTier.FLEX,
        coordinates: new Coordinates(-34.6019, -58.3748),
        activities: ['Musculación', 'Fitness'],
        services: ['Lockers'],
      }),
      new Branch({
        id: 999,
        name: 'SportClub Sede En Remodelación',
        address: 'Av. Libertador 1000',
        province: 'Capital Federal',
        minTier: MembershipTier.FLEX,
        coordinates: new Coordinates(-34.585, -58.39),
        activities: ['Fitness'],
        services: [],
        active: false,
      }),
    ];
  }
}

