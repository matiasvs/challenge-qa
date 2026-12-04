import { CheckoutBackendPort } from './adapters';
import {
  BillingCycle,
  FlexMonthlyStatement,
  PlanCardViewModel,
  PlanQuoteDTO,
  PlanTierWeb,
} from './models';
import {
  buildCheckoutUrls,
  calculateFlexMonthlyTotal,
  formatArsAmount,
} from './rules';

const DISPLAY_ORDER: Readonly<Record<PlanTierWeb, number>> = {
  [PlanTierWeb.PLUS]: 0,
  [PlanTierWeb.FLEX]: 1,
  [PlanTierWeb.TOTAL]: 2,
};

export class PlanCatalogService {
  constructor(private readonly backendClient: CheckoutBackendPort) {}

  getOrderedQuotes(cycle: BillingCycle): PlanQuoteDTO[] {
    const quotes = this.backendClient.fetchQuotesByCycle(cycle);
    return [...quotes].sort(
      (left, right) =>
        (DISPLAY_ORDER[left.tier] ?? 99) - (DISPLAY_ORDER[right.tier] ?? 99),
    );
  }

  simulateFlexMonth(plusVisits: number, totalVisits: number): FlexMonthlyStatement {
    const flexQuote = this.backendClient.fetchSingleQuote(
      PlanTierWeb.FLEX,
      BillingCycle.MENSUAL,
    );
    const totalQuote = this.backendClient.fetchSingleQuote(
      PlanTierWeb.TOTAL,
      BillingCycle.MENSUAL,
    );

    return calculateFlexMonthlyTotal(
      flexQuote.priceArs,
      flexQuote.plusAccessFeeArs ?? 0,
      flexQuote.totalAccessFeeArs ?? 0,
      totalQuote.priceArs,
      plusVisits,
      totalVisits,
    );
  }
}

export class PlanShowcasePresenter {
  constructor(private readonly catalogService: PlanCatalogService) {}

  renderCards(selectedCycle: BillingCycle): PlanCardViewModel[] {
    const quotes = this.catalogService.getOrderedQuotes(selectedCycle);
    const periodUnit: 'mes' | 'año' =
      selectedCycle === BillingCycle.MENSUAL ? 'mes' : 'año';

    return quotes.map((quote) => {
      const { primaryUrl, secondaryUrl } = buildCheckoutUrls(quote);
      return {
        heading: `PLAN ${quote.tier}`,
        cycleBadge: selectedCycle,
        formattedPrice: `$ ${formatArsAmount(quote.priceArs)}`,
        periodUnit,
        sedesHeadline: quote.sedesLabel,
        primaryCtaUrl: primaryUrl,
        installmentsCtaUrl: secondaryUrl,
        includedTiers: quote.includedTiers,
        showNewBadge: Boolean(quote.isNewBadge),
      };
    });
  }
}

