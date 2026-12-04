import { describe, expect, it } from 'vitest';
import {
  BillingCycle,
  CheckoutBackendError,
  PlanCatalogService,
  PlanShowcasePresenter,
  StubCheckoutBackendClient,
} from '../../src/planes-web-domain';

describe('2.3 Integration Testing — Planes Web Showcase & Catalog', () => {
  it('switching billing cycle from MENSUAL to ANUAL updates prices, periods, and installment links', () => {
    const backend = new StubCheckoutBackendClient();
    const service = new PlanCatalogService(backend);
    const presenter = new PlanShowcasePresenter(service);

    const monthlyCards = presenter.renderCards(BillingCycle.MENSUAL);
    expect(monthlyCards.map((card) => card.heading)).toEqual([
      'PLAN PLUS',
      'PLAN FLEX',
      'PLAN TOTAL',
    ]);
    expect(monthlyCards.map((card) => card.formattedPrice)).toEqual([
      '$ 90.000',
      '$ 57.000',
      '$ 105.000',
    ]);
    expect(monthlyCards.every((card) => card.periodUnit === 'mes')).toBe(true);
    expect(monthlyCards.every((card) => card.installmentsCtaUrl === null)).toBe(true);
    expect(monthlyCards[1].showNewBadge).toBe(true);

    const annualCards = presenter.renderCards(BillingCycle.ANUAL);
    expect(annualCards.map((card) => card.formattedPrice)).toEqual([
      '$ 1.080.000',
      '$ 684.000',
      '$ 1.260.000',
    ]);
    expect(annualCards.every((card) => card.periodUnit === 'año')).toBe(true);
    expect(annualCards[0].installmentsCtaUrl).toBe(
      'https://pagar.sportclub.com.ar/paso2/promocion-plan-plus-anual-6-cuotas-ecommerce',
    );
    expect(annualCards[1].installmentsCtaUrl).toBeNull();
    expect(annualCards[2].installmentsCtaUrl).toBe(
      'https://pagar.sportclub.com.ar/paso2/promocion-plan-total-anual-6-cuotas-ecommerce',
    );
  });

  it('Flex simulation integrates catalog tariffs with the monthly cap rule', () => {
    const backend = new StubCheckoutBackendClient();
    const service = new PlanCatalogService(backend);

    const statement = service.simulateFlexMonth(5, 4);
    expect(statement.baseFeeArs).toBe(57_000);
    expect(statement.capLimitArs).toBe(105_000);
    expect(statement.uncappedTotalArs).toBe(119_000);
    expect(statement.finalAmountArs).toBe(105_000);
    expect(statement.bonifiedAmountArs).toBe(14_000);
    expect(statement.capApplied).toBe(true);
  });

  it('backend failure on ANUAL cycle propagates cleanly without corrupting MENSUAL flow', () => {
    const degradedBackend = new StubCheckoutBackendClient({
      failingCycles: new Set([BillingCycle.ANUAL]),
    });
    const service = new PlanCatalogService(degradedBackend);
    const presenter = new PlanShowcasePresenter(service);

    expect(presenter.renderCards(BillingCycle.MENSUAL)).toHaveLength(3);
    expect(() => presenter.renderCards(BillingCycle.ANUAL)).toThrowError(
      CheckoutBackendError,
    );
    expect(() => presenter.renderCards(BillingCycle.ANUAL)).toThrowError(
      /Error 503/,
    );
  });
});

