import { BillingCycle, PlanQuoteDTO, PlanTierWeb } from './models';

export class CheckoutBackendError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CheckoutBackendError';
  }
}

export interface CheckoutBackendPort {
  fetchQuotesByCycle(cycle: BillingCycle): PlanQuoteDTO[];
  fetchSingleQuote(tier: PlanTierWeb, cycle: BillingCycle): PlanQuoteDTO;
}

export interface StubCheckoutBackendOptions {
  readonly quotes?: readonly PlanQuoteDTO[];
  readonly failingCycles?: ReadonlySet<BillingCycle>;
}

/**
 * In-memory representation of buenclub-checkout-backend.prod.sportclub.com.ar
 * populated with the public production tariffs observed in DevTools.
 */
export class StubCheckoutBackendClient implements CheckoutBackendPort {
  private readonly quotes: readonly PlanQuoteDTO[];
  private readonly failingCycles: ReadonlySet<BillingCycle>;

  constructor(options: StubCheckoutBackendOptions = {}) {
    this.quotes = options.quotes ?? StubCheckoutBackendClient.productionSnapshotQuotes();
    this.failingCycles = options.failingCycles ?? new Set<BillingCycle>();
  }

  fetchQuotesByCycle(cycle: BillingCycle): PlanQuoteDTO[] {
    if (this.failingCycles.has(cycle)) {
      throw new CheckoutBackendError(
        `Error 503 consultando planes para ciclo ${cycle}`,
      );
    }
    return this.quotes.filter((quote) => quote.cycle === cycle);
  }

  fetchSingleQuote(tier: PlanTierWeb, cycle: BillingCycle): PlanQuoteDTO {
    const match = this.fetchQuotesByCycle(cycle).find((quote) => quote.tier === tier);
    if (!match) {
      throw new Error(`No existe cotización para tier=${tier}, cycle=${cycle}`);
    }
    return match;
  }

  static productionSnapshotQuotes(): PlanQuoteDTO[] {
    return [
      {
        slug: 'promocion-plan-plus-mensual-ecommerce',
        tier: PlanTierWeb.PLUS,
        cycle: BillingCycle.MENSUAL,
        priceArs: 90_000,
        sedesLabel: '¡Accedé a +950 sedes!',
        includedTiers: ['Flex', 'Plus'],
      },
      {
        slug: 'promocion-flex-mensual-ecommerce',
        tier: PlanTierWeb.FLEX,
        cycle: BillingCycle.MENSUAL,
        priceArs: 57_000,
        sedesLabel: '¡Accedé a +600 sedes!',
        includedTiers: ['Flex'],
        isNewBadge: true,
        plusAccessFeeArs: 6_000,
        totalAccessFeeArs: 8_000,
      },
      {
        slug: 'promocion-plan-total-mensual-ecommerce',
        tier: PlanTierWeb.TOTAL,
        cycle: BillingCycle.MENSUAL,
        priceArs: 105_000,
        sedesLabel: '¡Accedé a +1.100 sedes!',
        includedTiers: ['Flex', 'Plus', 'Total'],
      },
      {
        slug: 'promocion-plan-plus-anual-ecommerce-1-cuota',
        tier: PlanTierWeb.PLUS,
        cycle: BillingCycle.ANUAL,
        priceArs: 1_080_000,
        sedesLabel: '¡Accedé a +950 sedes!',
        includedTiers: ['Flex', 'Plus'],
        supportsSixInstallments: true,
        installmentsSlug: 'promocion-plan-plus-anual-6-cuotas-ecommerce',
      },
      {
        slug: 'promocion-flex-anual-ecommerce',
        tier: PlanTierWeb.FLEX,
        cycle: BillingCycle.ANUAL,
        priceArs: 684_000,
        sedesLabel: '¡Accedé a +600 sedes!',
        includedTiers: ['Flex'],
        isNewBadge: true,
        supportsSixInstallments: false,
        plusAccessFeeArs: 6_000,
        totalAccessFeeArs: 8_000,
      },
      {
        slug: 'promocion-plan-total-anual-ecommerce-1-cuota',
        tier: PlanTierWeb.TOTAL,
        cycle: BillingCycle.ANUAL,
        priceArs: 1_260_000,
        sedesLabel: '¡Accedé a +1.100 sedes!',
        includedTiers: ['Flex', 'Plus', 'Total'],
        supportsSixInstallments: true,
        installmentsSlug: 'promocion-plan-total-anual-6-cuotas-ecommerce',
      },
    ];
  }
}

