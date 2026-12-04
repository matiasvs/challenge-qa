export enum MembershipTier {
  FLEX = 1,
  PLUS = 2,
  TOTAL = 3,
  ELITE = 4,
}

export function membershipTierFromLabel(label: string): MembershipTier {
  const normalized = label.trim().toUpperCase();
  const mapping: Readonly<Record<string, MembershipTier>> = {
    FLEX: MembershipTier.FLEX,
    PLUS: MembershipTier.PLUS,
    TOTAL: MembershipTier.TOTAL,
    ELITE: MembershipTier.ELITE,
  };
  const resolved = mapping[normalized];
  if (resolved === undefined) {
    throw new Error(`Plan desconocido: ${label}`);
  }
  return resolved;
}

export function membershipTierLabel(tier: MembershipTier): string {
  const labels: Readonly<Record<MembershipTier, string>> = {
    [MembershipTier.FLEX]: 'Flex',
    [MembershipTier.PLUS]: 'Plus',
    [MembershipTier.TOTAL]: 'Total',
    [MembershipTier.ELITE]: 'Elite',
  };
  return labels[tier];
}

export enum ProtectedFeature {
  BROWSE_SEDES = 'BROWSE_SEDES',
  VIEW_SEDE_DETAIL = 'VIEW_SEDE_DETAIL',
  SCAN_QR = 'SCAN_QR',
  REDEEM_BENEFICIO = 'REDEEM_BENEFICIO',
}

export class Coordinates {
  readonly latitude: number;
  readonly longitude: number;

  constructor(latitude: number, longitude: number) {
    if (latitude < -90 || latitude > 90) {
      throw new Error(`Latitud fuera de rango [-90, 90]: ${latitude}`);
    }
    if (longitude < -180 || longitude > 180) {
      throw new Error(`Longitud fuera de rango [-180, 180]: ${longitude}`);
    }
    this.latitude = latitude;
    this.longitude = longitude;
  }
}

export class UserSession {
  readonly isMember: boolean;
  readonly memberId: string | null;
  readonly activePlan: MembershipTier | null;

  private constructor(
    isMember: boolean,
    memberId: string | null,
    activePlan: MembershipTier | null,
  ) {
    this.isMember = isMember;
    this.memberId = memberId;
    this.activePlan = activePlan;
  }

  static guest(): UserSession {
    return new UserSession(false, null, null);
  }

  static member(memberId: string, plan: MembershipTier): UserSession {
    const cleanId = memberId.trim();
    if (!cleanId) {
      throw new Error('El socio autenticado requiere un memberId válido.');
    }
    return new UserSession(true, cleanId, plan);
  }
}

export interface BranchProps {
  readonly id: number;
  readonly name: string;
  readonly address: string;
  readonly province: string;
  readonly minTier: MembershipTier;
  readonly coordinates: Coordinates;
  readonly activities?: readonly string[];
  readonly services?: readonly string[];
  readonly scheduleSummary?: string;
  readonly active?: boolean;
}

export class Branch {
  readonly id: number;
  readonly name: string;
  readonly address: string;
  readonly province: string;
  readonly minTier: MembershipTier;
  readonly coordinates: Coordinates;
  readonly activities: readonly string[];
  readonly services: readonly string[];
  readonly scheduleSummary: string;
  readonly active: boolean;

  constructor(props: BranchProps) {
    this.id = props.id;
    this.name = props.name;
    this.address = props.address;
    this.province = props.province;
    this.minTier = props.minTier;
    this.coordinates = props.coordinates;
    this.activities = props.activities ?? [];
    this.services = props.services ?? [];
    this.scheduleSummary = props.scheduleSummary ?? 'Lunes a Viernes 7 a 22hs';
    this.active = props.active ?? true;
  }

  get detailSelectorId(): string {
    return `ver-mas-${this.id}`;
  }
}

export interface BranchFilterCriteriaProps {
  readonly plan?: MembershipTier | null;
  readonly query?: string;
  readonly province?: string | null;
  readonly activity?: string | null;
  readonly service?: string | null;
}

export class BranchFilterCriteria {
  readonly plan: MembershipTier | null;
  readonly query: string;
  readonly province: string | null;
  readonly activity: string | null;
  readonly service: string | null;

  constructor(props: BranchFilterCriteriaProps = {}) {
    this.plan = props.plan ?? null;
    this.query = props.query ?? '';
    this.province = props.province ?? null;
    this.activity = props.activity ?? null;
    this.service = props.service ?? null;
  }

  get hasActiveFilters(): boolean {
    return (
      this.plan !== null ||
      this.query.trim().length > 0 ||
      Boolean(this.province && this.province.trim()) ||
      Boolean(this.activity && this.activity.trim()) ||
      Boolean(this.service && this.service.trim())
    );
  }

  static empty(): BranchFilterCriteria {
    return new BranchFilterCriteria();
  }
}

export interface BranchSummaryItem {
  readonly id: number;
  readonly name: string;
  readonly address: string;
  readonly province: string;
  readonly minTier: MembershipTier;
  readonly detailSelectorId: string;
  readonly distanceKm: number | null;
}

export interface AccessGateDecision {
  readonly allowed: boolean;
  readonly modalTitle?: string;
  readonly modalMessage?: string;
  readonly requiresLoginCta?: boolean;
}

