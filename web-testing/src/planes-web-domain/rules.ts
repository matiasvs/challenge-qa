import {
  BillingCycle,
  FlexMonthlyStatement,
  PlanQuoteDTO,
  PlanTierWeb,
} from './models';

export const CHECKOUT_BASE_URL = 'https://checkout.sportclub.com.ar/paso2';
export const INSTALLMENTS_BASE_URL = 'https://pagar.sportclub.com.ar/paso2';

export interface CheckoutUrlsResult {
  readonly primaryUrl: string;
  readonly secondaryUrl: string | null;
}

/**
 * Formats integer ARS amounts with dot thousands separator (e.g. 1080000 -> "1.080.000").
 */
export function formatArsAmount(amount: number): string {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`El monto del plan debe ser estrictamente positivo: ${amount}`);
  }
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Builds the primary checkout URL and, when applicable, the 6-installments URL.
 */
export function buildCheckoutUrls(quote: PlanQuoteDTO): CheckoutUrlsResult {
  const cleanSlug = quote.slug.trim();
  if (!cleanSlug) {
    throw new Error('El plan requiere un slug de checkout válido.');
  }

  const primaryUrl = `${CHECKOUT_BASE_URL}/${cleanSlug}`;
  const cleanInstallmentsSlug = quote.installmentsSlug?.trim() ?? '';

  const isEligibleForSixInstallments =
    quote.cycle === BillingCycle.ANUAL &&
    (quote.tier === PlanTierWeb.PLUS || quote.tier === PlanTierWeb.TOTAL) &&
    Boolean(quote.supportsSixInstallments) &&
    cleanInstallmentsSlug.length > 0;

  return {
    primaryUrl,
    secondaryUrl: isEligibleForSixInstallments
      ? `${INSTALLMENTS_BASE_URL}/${cleanInstallmentsSlug}`
      : null,
  };
}

/**
 * Applies the Plan Flex monthly cap rule against the monthly Plan Total ceiling.
 */
export function calculateFlexMonthlyTotal(
  flexBaseArs: number,
  plusAccessFeeArs: number,
  totalAccessFeeArs: number,
  planTotalMonthlyCapArs: number,
  plusVisits: number,
  totalVisits: number,
): FlexMonthlyStatement {
  if (plusVisits < 0 || totalVisits < 0) {
    throw new Error('La cantidad de accesos adicionales no puede ser negativa.');
  }
  if (flexBaseArs <= 0 || planTotalMonthlyCapArs <= 0) {
    throw new Error('Las tarifas base y tope deben ser mayores a cero.');
  }
  if (flexBaseArs > planTotalMonthlyCapArs) {
    throw new Error('La tarifa base Flex no puede superar el valor del Plan Total mensual.');
  }

  const rawExtraChargesArs =
    plusVisits * plusAccessFeeArs + totalVisits * totalAccessFeeArs;
  const uncappedTotalArs = flexBaseArs + rawExtraChargesArs;
  const finalAmountArs = Math.min(uncappedTotalArs, planTotalMonthlyCapArs);
  const bonifiedAmountArs = Math.max(0, uncappedTotalArs - planTotalMonthlyCapArs);

  return {
    baseFeeArs: flexBaseArs,
    plusVisits,
    totalVisits,
    rawExtraChargesArs,
    uncappedTotalArs,
    capLimitArs: planTotalMonthlyCapArs,
    finalAmountArs,
    bonifiedAmountArs,
    capApplied: uncappedTotalArs > planTotalMonthlyCapArs,
  };
}

