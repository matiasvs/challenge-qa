import { describe, expect, it } from 'vitest';
import {
  BranchDiscoveryService,
  BranchFilterCriteria,
  BranchNotFoundError,
  Coordinates,
  DeviceLocationProvider,
  InMemoryBranchRepository,
  LocationPermissionState,
  MembershipTier,
  UserSession,
} from '../../src/sedes-domain';

describe('1.3 Integration Testing — Mobile Sedes Discovery Flow', () => {
  it('filters by TOTAL plan and "Palermo" query, then opens branch detail (ver-mas-168)', () => {
    const repo = new InMemoryBranchRepository();
    const location = new DeviceLocationProvider(LocationPermissionState.DENIED);
    const service = new BranchDiscoveryService(repo, location);
    const guest = UserSession.guest();

    const criteria = new BranchFilterCriteria({
      plan: MembershipTier.TOTAL,
      query: 'Palermo',
    });
    const results = service.searchBranches(criteria);

    expect(results).toHaveLength(1);
    const summary = results[0];
    expect(summary.id).toBe(168);
    expect(summary.name).toBe('Familia SportClub Urban Six Palermo');
    expect(summary.detailSelectorId).toBe('ver-mas-168');
    expect(summary.distanceKm).toBeNull();

    const detail = service.getBranchDetail(summary.id, guest);
    expect(detail.address).toBe('Humbodlt 1981');
    expect(detail.activities).toContain('Fitness');
    expect(detail.scheduleSummary).toBe('Lunes a Viernes 7 a 22hs');
  });

  it('location permission DENIED vs GRANTED changes ordering and computes Haversine distances', () => {
    const repo = new InMemoryBranchRepository();

    const deniedService = new BranchDiscoveryService(
      repo,
      new DeviceLocationProvider(LocationPermissionState.DENIED),
    );
    const fallbackList = deniedService.searchBranches();
    expect(fallbackList.slice(0, 3).map((item) => item.id)).toEqual([1, 2, 3]);
    expect(fallbackList.every((item) => item.distanceKm === null)).toBe(true);
    expect(fallbackList.map((item) => item.id)).not.toContain(999);

    const grantedService = new BranchDiscoveryService(
      repo,
      new DeviceLocationProvider(
        LocationPermissionState.GRANTED,
        new Coordinates(-34.582, -58.436),
      ),
    );
    const proximityList = grantedService.searchBranches();
    expect(proximityList[0].id).toBe(168);
    expect(proximityList[0].distanceKm).not.toBeNull();
    expect(proximityList[0].distanceKm!).toBeLessThan(0.5);
    expect(proximityList[proximityList.length - 1].id).toBe(2);
  });

  it('plan tier filtering (Flex vs Elite) and empty criteria reset across catalog', () => {
    const repo = new InMemoryBranchRepository();
    const location = new DeviceLocationProvider(LocationPermissionState.DENIED);
    const service = new BranchDiscoveryService(repo, location);

    const flexOnly = service.searchBranches(
      new BranchFilterCriteria({ plan: MembershipTier.FLEX }),
    );
    expect(flexOnly.map((branch) => branch.id)).toEqual([305]);

    const eliteAll = service.searchBranches(
      new BranchFilterCriteria({ plan: MembershipTier.ELITE }),
    );
    expect(eliteAll.map((branch) => branch.id)).toContain(210);
    expect(eliteAll).toHaveLength(6);

    const cleared = service.searchBranches(BranchFilterCriteria.empty());
    expect(cleared).toHaveLength(6);
  });

  it('guest journey allows Sedes badge/detail, rejects inactive branch, and gates QR', () => {
    const repo = new InMemoryBranchRepository();
    const location = new DeviceLocationProvider(LocationPermissionState.DENIED);
    const service = new BranchDiscoveryService(repo, location);
    const guest = UserSession.guest();

    expect(service.getMapPlanBadge(guest)).toBe('Sin plan activo');

    expect(() => service.getBranchDetail(999, guest)).toThrowError(
      BranchNotFoundError,
    );

    const qrGate = service.attemptQrScan(guest);
    expect(qrGate.allowed).toBe(false);
    expect(qrGate.modalMessage).toBe('Para escanear el QR debes ser socio');
  });
});

