import { describe, expect, it, vi } from 'vitest';
import {
  Branch,
  BranchDiscoveryService,
  BranchFilterCriteria,
  BranchNotFoundError,
  BranchProps,
  BranchRepositoryPort,
  Coordinates,
  LocationProviderPort,
  MembershipTier,
  ProtectedFeature,
  UserSession,
  evaluateFeatureAccess,
  formatPlanBadgeLabel,
  haversineDistanceKm,
  isBranchAccessibleForTier,
  matchesFilterCriteria,
  normalizeText,
} from '../../src/sedes-domain';

function sampleBranch(overrides: Partial<BranchProps> = {}): Branch {
  return new Branch({
    id: 168,
    name: 'Familia SportClub Urban Six Palermo',
    address: 'Humbodlt 1981',
    province: 'Capital Federal',
    minTier: MembershipTier.TOTAL,
    coordinates: new Coordinates(-34.5818, -58.4362),
    activities: ['Fitness', 'Funcional'],
    services: ['Vestuarios', 'Duchas'],
    active: true,
    ...overrides,
  });
}

describe('1.2 Unit Testing — Text Normalization', () => {
  it('removes accents, lowercases, and collapses extra spaces', () => {
    expect(normalizeText('  SportClub   Hípico  Alemán  ')).toBe(
      'sportclub hipico aleman',
    );
    expect(normalizeText('TUCUMÁN')).toBe('tucuman');
  });

  it('returns empty string for empty or whitespace-only input', () => {
    expect(normalizeText('')).toBe('');
    expect(normalizeText('    ')).toBe('');
  });
});

describe('1.2 Unit Testing — Membership Tier Hierarchy', () => {
  it.each([
    [MembershipTier.FLEX, MembershipTier.FLEX, true],
    [MembershipTier.PLUS, MembershipTier.FLEX, false],
    [MembershipTier.FLEX, MembershipTier.TOTAL, true],
    [MembershipTier.PLUS, MembershipTier.TOTAL, true],
    [MembershipTier.TOTAL, MembershipTier.TOTAL, true],
    [MembershipTier.ELITE, MembershipTier.TOTAL, false],
    [MembershipTier.ELITE, MembershipTier.ELITE, true],
  ])(
    'evaluates branchMinTier=%i against selectedTier=%i as %s',
    (branchTier, selectedTier, expected) => {
      expect(isBranchAccessibleForTier(branchTier, selectedTier)).toBe(expected);
    },
  );
});

describe('1.2 Unit Testing — Branch Filter Matching', () => {
  it('matches accent-insensitive query combined with a compatible plan', () => {
    const branch = sampleBranch({
      name: 'SportClub Tucumán',
      province: 'Tucumán',
      minTier: MembershipTier.PLUS,
    });
    const criteria = new BranchFilterCriteria({
      plan: MembershipTier.TOTAL,
      query: 'tucuman',
    });
    expect(matchesFilterCriteria(branch, criteria)).toBe(true);
  });

  it('rejects inactive branch even when filters are empty', () => {
    const inactiveBranch = sampleBranch({ active: false });
    expect(
      matchesFilterCriteria(inactiveBranch, BranchFilterCriteria.empty()),
    ).toBe(false);
  });

  it('rejects branch when requested activity is not offered', () => {
    const branch = sampleBranch({ activities: ['Fitness', 'Funcional'] });
    const criteria = new BranchFilterCriteria({ activity: 'Natación' });
    expect(matchesFilterCriteria(branch, criteria)).toBe(false);
  });
});

describe('1.2 Unit Testing — Geo & Coordinates Validation', () => {
  it('rejects out-of-bounds latitude and longitude coordinates', () => {
    expect(() => new Coordinates(-95.0, -58.4)).toThrowError(
      /Latitud fuera de rango/,
    );
    expect(() => new Coordinates(-34.6, 185.0)).toThrowError(
      /Longitud fuera de rango/,
    );
  });

  it('computes 0.0 km Haversine distance for identical coordinates', () => {
    const point = new Coordinates(-34.5818, -58.4362);
    expect(haversineDistanceKm(point, point)).toBe(0);
  });
});

describe('1.2 Unit Testing — Non-Member Access Gate & Plan Badge', () => {
  it('guest plan badge avoids the trailing-space defect ("Plan ")', () => {
    const guest = UserSession.guest();
    const label = formatPlanBadgeLabel(guest);
    expect(label).toBe('Sin plan activo');
    expect(label.endsWith(' ')).toBe(false);
  });

  it('guest is allowed to browse Sedes but blocked from QR with login prompt', () => {
    const guest = UserSession.guest();
    const sedesDecision = evaluateFeatureAccess(
      guest,
      ProtectedFeature.BROWSE_SEDES,
    );
    const qrDecision = evaluateFeatureAccess(guest, ProtectedFeature.SCAN_QR);

    expect(sedesDecision.allowed).toBe(true);
    expect(qrDecision.allowed).toBe(false);
    expect(qrDecision.modalTitle).toBe('Atención');
    expect(qrDecision.modalMessage).toBe('Para escanear el QR debes ser socio');
    expect(qrDecision.requiresLoginCta).toBe(true);
  });
});

describe('1.2 Unit Testing — BranchDiscoveryService Isolated with Mocks', () => {
  it('throws BranchNotFoundError when mocked repository returns null', () => {
    const getByIdMock = vi.fn<(branchId: number) => Branch | null>(() => null);
    const mockRepo: BranchRepositoryPort = {
      listAll: vi.fn(() => []),
      getById: getByIdMock,
    };
    const mockLoc: LocationProviderPort = {
      getUserCoordinates: vi.fn(() => null),
    };

    const service = new BranchDiscoveryService(mockRepo, mockLoc);

    expect(() => service.getBranchDetail(404, UserSession.guest())).toThrowError(
      BranchNotFoundError,
    );
    expect(() => service.getBranchDetail(404, UserSession.guest())).toThrowError(
      /id=404/,
    );
    expect(getByIdMock).toHaveBeenCalledWith(404);
  });
});

