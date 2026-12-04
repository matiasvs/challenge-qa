import {
  AccessGateDecision,
  Branch,
  BranchFilterCriteria,
  Coordinates,
  MembershipTier,
  ProtectedFeature,
  UserSession,
  membershipTierLabel,
} from './models';

const EARTH_RADIUS_KM = 6371.0;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Normalizes text by stripping accents/diacritics, lowercasing, and collapsing spaces.
 */
export function normalizeText(raw: string): string {
  if (!raw) {
    return '';
  }
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Evaluates hierarchical plan eligibility: FLEX < PLUS < TOTAL < ELITE.
 */
export function isBranchAccessibleForTier(
  branchMinTier: MembershipTier,
  selectedTier: MembershipTier,
): boolean {
  return branchMinTier <= selectedTier;
}

/**
 * Checks whether an active branch matches all active filter criteria simultaneously.
 */
export function matchesFilterCriteria(
  branch: Branch,
  criteria: BranchFilterCriteria,
): boolean {
  if (!branch.active) {
    return false;
  }

  if (
    criteria.plan !== null &&
    !isBranchAccessibleForTier(branch.minTier, criteria.plan)
  ) {
    return false;
  }

  const normalizedQuery = normalizeText(criteria.query);
  if (normalizedQuery) {
    const haystack = normalizeText(
      `${branch.name} ${branch.address} ${branch.province}`,
    );
    if (!haystack.includes(normalizedQuery)) {
      return false;
    }
  }

  if (criteria.province && criteria.province.trim()) {
    if (normalizeText(branch.province) !== normalizeText(criteria.province)) {
      return false;
    }
  }

  if (criteria.activity && criteria.activity.trim()) {
    const targetActivity = normalizeText(criteria.activity);
    const offersActivity = branch.activities.some(
      (activity) => normalizeText(activity) === targetActivity,
    );
    if (!offersActivity) {
      return false;
    }
  }

  if (criteria.service && criteria.service.trim()) {
    const targetService = normalizeText(criteria.service);
    const offersService = branch.services.some(
      (service) => normalizeText(service) === targetService,
    );
    if (!offersService) {
      return false;
    }
  }

  return true;
}

/**
 * Computes orthodromic distance in kilometers using the Haversine formula.
 */
export function haversineDistanceKm(
  origin: Coordinates,
  destination: Coordinates,
): number {
  const lat1 = toRadians(origin.latitude);
  const lat2 = toRadians(destination.latitude);
  const dLat = toRadians(destination.latitude - origin.latitude);
  const dLon = toRadians(destination.longitude - origin.longitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

/**
 * Formats the map plan badge defensively to avoid the trailing-space defect ("Plan ") in v2.5.2.
 */
export function formatPlanBadgeLabel(session: UserSession): string {
  if (!session.isMember || session.activePlan === null) {
    return 'Sin plan activo';
  }
  return `Plan ${membershipTierLabel(session.activePlan)}`;
}

/**
 * Evaluates guest vs member access gates for protected mobile features.
 */
export function evaluateFeatureAccess(
  session: UserSession,
  feature: ProtectedFeature,
): AccessGateDecision {
  if (
    feature === ProtectedFeature.BROWSE_SEDES ||
    feature === ProtectedFeature.VIEW_SEDE_DETAIL
  ) {
    return { allowed: true };
  }

  if (session.isMember) {
    return { allowed: true };
  }

  if (feature === ProtectedFeature.SCAN_QR) {
    return {
      allowed: false,
      modalTitle: 'Atención',
      modalMessage: 'Para escanear el QR debes ser socio',
      requiresLoginCta: true,
    };
  }

  if (feature === ProtectedFeature.REDEEM_BENEFICIO) {
    return {
      allowed: false,
      modalTitle: 'Beneficio exclusivo para socios',
      modalMessage: 'Asociate o iniciá sesión para acceder a este descuento.',
      requiresLoginCta: true,
    };
  }

  return {
    allowed: false,
    modalTitle: 'Atención',
    modalMessage: 'Acceso restringido',
    requiresLoginCta: false,
  };
}

