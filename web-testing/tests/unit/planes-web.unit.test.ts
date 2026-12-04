import { describe, expect, it, vi } from 'vitest';
import {
  BillingCycle,
  CheckoutBackendPort,
  PlanCatalogService,
  PlanQuoteDTO,
  PlanTierWeb,
  buildCheckoutUrls,
  calculateFlexMonthlyTotal,
  formatArsAmount,
} from '../../src/planes-web-domain';

describe('2.2 Unit Testing — ARS Currency Formatting', () => {
  it.each([
    [57_000, '57.000'],
    [90_000, '90.000'],
    [105_000, '105.000'],
    [1_080_000, '1.080.000'],
    [1_260_000, '1.260.000'],
  ])('formats positive ARS amount %i as "%s" with dot thousands', (amount, expected) => {
    expect(formatArsAmount(amount)).toBe(expected);
  });

  it.each([0, -1, -90_000])(
    'rejects zero or negative price (%i)',
    (invalidAmount) => {
      expect(() => formatArsAmount(invalidAmount)).toThrowError(
        /estrictamente positivo/,
      );
    },
  );
});

describe('2.2 Unit Testing — Checkout URL Routing', () => {
  it('monthly plan never exposes six installments URL', () => {
    const quote: PlanQuoteDTO = {
      slug: 'promocion-plan-plus-mensual-ecommerce',
      tier: PlanTierWeb.PLUS,
      cycle: BillingCycle.MENSUAL,
      priceArs: 90_000,
      sedesLabel: '¡Accedé a +950 sedes!',
      includedTiers: ['Flex', 'Plus'],
      supportsSixInstallments: true,
      installmentsSlug: 'promocion-plan-plus-anual-6-cuotas-ecommerce',
    };

    const { primaryUrl, secondaryUrl } = buildCheckoutUrls(quote);
    expect(primaryUrl).toBe(
      'https://checkout.sportclub.com.ar/paso2/promocion-plan-plus-mensual-ecommerce',
    );
    expect(secondaryUrl).toBeNull();
  });

  it('annual Total plan exposes both single payment and six installments domains', () => {
    const quote: PlanQuoteDTO = {
      slug: 'promocion-plan-total-anual-ecommerce-1-cuota',
      tier: PlanTierWeb.TOTAL,
      cycle: BillingCycle.ANUAL,
      priceArs: 1_260_000,
      sedesLabel: '¡Accedé a +1.100 sedes!',
      includedTiers: ['Flex', 'Plus', 'Total'],
      supportsSixInstallments: true,
      installmentsSlug: 'promocion-plan-total-anual-6-cuotas-ecommerce',
    };

    const { primaryUrl, secondaryUrl } = buildCheckoutUrls(quote);
    expect(primaryUrl).toBe(
      'https://checkout.sportclub.com.ar/paso2/promocion-plan-total-anual-ecommerce-1-cuota',
    );
    expect(secondaryUrl).toBe(
      'https://pagar.sportclub.com.ar/paso2/promocion-plan-total-anual-6-cuotas-ecommerce',
    );
  });

  it('annual Flex plan does not expose six installments URL', () => {
    const quote: PlanQuoteDTO = {
      slug: 'promocion-flex-anual-ecommerce',
      tier: PlanTierWeb.FLEX,
      cycle: BillingCycle.ANUAL,
      priceArs: 684_000,
      sedesLabel: '¡Accedé a +600 sedes!',
      includedTiers: ['Flex'],
      supportsSixInstallments: false,
    };

    const { primaryUrl, secondaryUrl } = buildCheckoutUrls(quote);
    expect(primaryUrl).toBe(
      'https://checkout.sportclub.com.ar/paso2/promocion-flex-anual-ecommerce',
    );
    expect(secondaryUrl).toBeNull();
  });

  it('empty slug throws a validation error', () => {
    const quote: PlanQuoteDTO = {
      slug: '   ',
      tier: PlanTierWeb.PLUS,
      cycle: BillingCycle.MENSUAL,
      priceArs: 90_000,
      sedesLabel: '+950',
      includedTiers: ['Flex', 'Plus'],
    };

    expect(() => buildCheckoutUrls(quote)).toThrowError(/slug de checkout válido/);
  });
});

describe('2.2 Unit Testing — Plan Flex Monthly Cap Rule', () => {
  it('zero extra visits charges only the Flex base fee', () => {
    const statement = calculateFlexMonthlyTotal(
      57_000,
      6_000,
      8_000,
      105_000,
      0,
      0,
    );
    expect(statement.finalAmountArs).toBe(57_000);
    expect(statement.bonifiedAmountArs).toBe(0);
    expect(statement.capApplied).toBe(false);
  });

  it('moderate extra visits below cap are billed linearly', () => {
    const statement = calculateFlexMonthlyTotal(
      57_000,
      6_000,
      8_000,
      105_000,
      2,
      1,
    );
    expect(statement.uncappedTotalArs).toBe(77_000);
    expect(statement.finalAmountArs).toBe(77_000);
    expect(statement.bonifiedAmountArs).toBe(0);
    expect(statement.capApplied).toBe(false);
  });

  it('exact cap boundary does not bonify extra amount', () => {
    const statement = calculateFlexMonthlyTotal(
      57_000,
      6_000,
      8_000,
      105_000,
      8,
      0,
    );
    expect(statement.finalAmountArs).toBe(105_000);
    expect(statement.bonifiedAmountArs).toBe(0);
    expect(statement.capApplied).toBe(false);
  });

  it('exceeding Plan Total price caps charge and bonifies excess', () => {
    const statement = calculateFlexMonthlyTotal(
      57_000,
      6_000,
      8_000,
      105_000,
      0,
      7,
    );
    expect(statement.uncappedTotalArs).toBe(113_000);
    expect(statement.finalAmountArs).toBe(105_000);
    expect(statement.bonifiedAmountArs).toBe(8_000);
    expect(statement.capApplied).toBe(true);
  });

  it('rejects negative visits or inverted cap', () => {
    expect(() =>
      calculateFlexMonthlyTotal(57_000, 6_000, 8_000, 105_000, -1, 0),
    ).toThrowError(/negativa/);

    expect(() =>
      calculateFlexMonthlyTotal(120_000, 6_000, 8_000, 105_000, 0, 0),
    ).toThrowError(/no puede superar/);
  });
});

describe('2.2 Unit Testing — PlanCatalogService Isolated Ordering', () => {
  it('orders cards strictly as PLUS -> FLEX -> TOTAL using a mocked backend port', () => {
    const fetchQuotesByCycleMock = vi.fn<(cycle: BillingCycle) => PlanQuoteDTO[]>(
      () => [
        {
          slug: 's-total',
          tier: PlanTierWeb.TOTAL,
          cycle: BillingCycle.MENSUAL,
          priceArs: 105_000,
          sedesLabel: '+1100',
          includedTiers: ['Total'],
        },
        {
          slug: 's-flex',
          tier: PlanTierWeb.FLEX,
          cycle: BillingCycle.MENSUAL,
          priceArs: 57_000,
          sedesLabel: '+600',
          includedTiers: ['Flex'],
        },
        {
          slug: 's-plus',
          tier: PlanTierWeb.PLUS,
          cycle: BillingCycle.MENSUAL,
          priceArs: 90_000,
          sedesLabel: '+950',
          includedTiers: ['Plus'],
        },
      ],
    );

    const mockBackend: CheckoutBackendPort = {
      fetchQuotesByCycle: fetchQuotesByCycleMock,
      fetchSingleQuote: vi.fn(),
    };

    const service = new PlanCatalogService(mockBackend);
    const ordered = service.getOrderedQuotes(BillingCycle.MENSUAL);

    expect(ordered.map((quote) => quote.tier)).toEqual([
      PlanTierWeb.PLUS,
      PlanTierWeb.FLEX,
      PlanTierWeb.TOTAL,
    ]);
    expect(fetchQuotesByCycleMock).toHaveBeenCalledTimes(1);
    expect(fetchQuotesByCycleMock).toHaveBeenCalledWith(BillingCycle.MENSUAL);
  });
});

