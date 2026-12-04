export enum BillingCycle {
  MENSUAL = 'MENSUAL',
  ANUAL = 'ANUAL',
}

export enum PlanTierWeb {
  FLEX = 'FLEX',
  PLUS = 'PLUS',
  TOTAL = 'TOTAL',
}

export interface PlanQuoteDTO {
  readonly slug: string;
  readonly tier: PlanTierWeb;
  readonly cycle: BillingCycle;
  readonly priceArs: number;
  readonly sedesLabel: string;
  readonly includedTiers: readonly string[];
  readonly isNewBadge?: boolean;
  readonly supportsSixInstallments?: boolean;
  readonly installmentsSlug?: string | null;
  readonly plusAccessFeeArs?: number;
  readonly totalAccessFeeArs?: number;
}

export interface FlexMonthlyStatement {
  readonly baseFeeArs: number;
  readonly plusVisits: number;
  readonly totalVisits: number;
  readonly rawExtraChargesArs: number;
  readonly uncappedTotalArs: number;
  readonly capLimitArs: number;
  readonly finalAmountArs: number;
  readonly bonifiedAmountArs: number;
  readonly capApplied: boolean;
}

export interface PlanCardViewModel {
  readonly heading: string;
  readonly cycleBadge: string;
  readonly formattedPrice: string;
  readonly periodUnit: 'mes' | 'año';
  readonly sedesHeadline: string;
  readonly primaryCtaUrl: string;
  readonly installmentsCtaUrl: string | null;
  readonly includedTiers: readonly string[];
  readonly showNewBadge: boolean;
}

