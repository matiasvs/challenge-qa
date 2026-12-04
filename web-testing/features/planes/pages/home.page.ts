import { Locator, Page } from 'playwright';
import { BasePage } from '../../support/base.page';
import {
  DEFAULT_ELEMENT_TIMEOUT_MS,
  NAVIGATION_TIMEOUT_MS,
  WEB_BASE_URL,
} from '../../support/config';

export class HomePage extends BasePage {
  readonly heroHeading: Locator;
  readonly navConoceLasSedesLink: Locator;
  readonly navComerciosLink: Locator;
  readonly plansSectionHeading: Locator;
  readonly monthlyToggleButton: Locator;
  readonly annualToggleButton: Locator;
  readonly planPlusHeading: Locator;
  readonly planFlexHeading: Locator;
  readonly planTotalHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.heroHeading = page.getByRole('heading', {
      name: /TU MEMBRESÍA A OTRO NIVEL/i,
    });
    this.navConoceLasSedesLink = page
      .getByRole('navigation')
      .getByRole('link', { name: /Conocé las sedes/i });
    this.navComerciosLink = page
      .getByRole('navigation')
      .getByRole('link', { name: /Sumá tu comercio|Comercios/i })
      .first();
    this.plansSectionHeading = page.getByRole('heading', {
      name: /ELEGÍ TU PLAN/i,
    });
    this.monthlyToggleButton = page.getByRole('button', {
      name: 'Mensual',
      exact: true,
    });
    this.annualToggleButton = page.getByRole('button', {
      name: 'Anual',
      exact: true,
    });
    this.planPlusHeading = page.getByRole('heading', {
      name: 'PLAN PLUS',
      exact: true,
    });
    this.planFlexHeading = page.getByRole('heading', {
      name: 'PLAN FLEX',
      exact: true,
    });
    this.planTotalHeading = page.getByRole('heading', {
      name: 'PLAN TOTAL',
      exact: true,
    });
  }

  async open(): Promise<number> {
    const response = await this.page.goto(`${WEB_BASE_URL}/`, {
      waitUntil: 'domcontentloaded',
      timeout: NAVIGATION_TIMEOUT_MS,
    });
    await this.navConoceLasSedesLink.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    const status = response?.status() ?? 0;
    await this.showCurlResultBanner(
      'Carga inicial Landing SportClub',
      'GET',
      this.page.url(),
      null,
      status,
      { url: this.page.url(), homeLoaded: true },
    );
    return status;
  }

  async scrollToPlansComparator(): Promise<void> {
    await this.scrollAndAnnounce(
      this.plansSectionHeading,
      'Navegando a la sección "ELEGÍ TU PLAN" (#asociate)',
    );
    await this.planPlusHeading.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    await this.planFlexHeading.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    await this.planTotalHeading.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
  }

  async switchToAnnualCycle(): Promise<void> {
    await this.clickElement(this.annualToggleButton, 'Selector ciclo Anual');
  }

  async waitForCheckoutLink(hrefFragment: string): Promise<string> {
    const link = this.page.locator(`a[href*="${hrefFragment}"]`).first();
    await link.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    const href = (await link.getAttribute('href')) ?? '';
    await this.showVideoBanner(`Validado destino de checkout: ${href}`, 'info');
    return href;
  }

  async countCheckoutLinks(hrefFragment: string): Promise<number> {
    return this.page.locator(`a[href*="${hrefFragment}"]`).count();
  }

  async hasVisiblePriceText(pricePattern: string): Promise<boolean> {
    const locator = this.page.getByText(pricePattern, { exact: false }).first();
    await locator.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    return locator.isVisible();
  }

  async goToSedesDirectory(): Promise<void> {
    await this.clickElement(this.navConoceLasSedesLink, 'Conocé las sedes');
    await this.page.waitForURL(/\/sedes\/?$/, {
      timeout: NAVIGATION_TIMEOUT_MS,
    });
  }
}

