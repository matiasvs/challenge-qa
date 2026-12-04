import {
  AccessGateDecision,
  Branch,
  BranchFilterCriteria,
  BranchSummaryItem,
  ProtectedFeature,
  UserSession,
} from './models';
import { BranchRepositoryPort, LocationProviderPort } from './ports';
import {
  evaluateFeatureAccess,
  formatPlanBadgeLabel,
  haversineDistanceKm,
  matchesFilterCriteria,
} from './rules';

export class BranchNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BranchNotFoundError';
  }
}

export class BranchDiscoveryService {
  constructor(
    private readonly repository: BranchRepositoryPort,
    private readonly locationProvider: LocationProviderPort,
  ) {}

  searchBranches(criteria?: BranchFilterCriteria): BranchSummaryItem[] {
    const activeCriteria = criteria ?? BranchFilterCriteria.empty();
    const userCoords = this.locationProvider.getUserCoordinates();

    const matched: BranchSummaryItem[] = [];
    for (const branch of this.repository.listAll()) {
      if (!matchesFilterCriteria(branch, activeCriteria)) {
        continue;
      }

      const distanceKm =
        userCoords !== null
          ? haversineDistanceKm(userCoords, branch.coordinates)
          : null;

      matched.push({
        id: branch.id,
        name: branch.name,
        address: branch.address,
        province: branch.province,
        minTier: branch.minTier,
        detailSelectorId: branch.detailSelectorId,
        distanceKm,
      });
    }

    if (userCoords !== null) {
      matched.sort((left, right) => {
        const leftDist = left.distanceKm ?? Number.POSITIVE_INFINITY;
        const rightDist = right.distanceKm ?? Number.POSITIVE_INFINITY;
        return leftDist !== rightDist ? leftDist - rightDist : left.id - right.id;
      });
    } else {
      matched.sort((left, right) => left.id - right.id);
    }

    return matched;
  }

  getBranchDetail(branchId: number, session: UserSession): Branch {
    const gate = evaluateFeatureAccess(
      session,
      ProtectedFeature.VIEW_SEDE_DETAIL,
    );
    if (!gate.allowed) {
      throw new Error(
        gate.modalMessage ?? 'Acceso denegado al detalle de sede.',
      );
    }

    const branch = this.repository.getById(branchId);
    if (branch === null || !branch.active) {
      throw new BranchNotFoundError(
        `La sede con id=${branchId} no existe o no se encuentra activa.`,
      );
    }
    return branch;
  }

  attemptQrScan(session: UserSession): AccessGateDecision {
    return evaluateFeatureAccess(session, ProtectedFeature.SCAN_QR);
  }

  getMapPlanBadge(session: UserSession): string {
    return formatPlanBadgeLabel(session);
  }
}

