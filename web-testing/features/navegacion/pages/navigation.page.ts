import { Locator, Page } from 'playwright';
import { BasePage } from '../../support/base.page';
import {
  DEFAULT_ELEMENT_TIMEOUT_MS,
  NAVIGATION_TIMEOUT_MS,
  WEB_BASE_URL,
} from '../../support/config';

export class NavigationPage extends BasePage {
  readonly mainNav: Locator;
  readonly notFoundMessage: Locator;
  readonly returnHomeButton: Locator;
  readonly heroHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.mainNav = page.getByRole('navigation').first();
    this.notFoundMessage = page.getByText(/Tu página no fue encontrada/i);
    this.returnHomeButton = page
      .getByRole('link', { name: /Volver a SportClub/i })
      .or(page.getByRole('button', { name: /Volver a SportClub/i }))
      .first();
    this.heroHeading = page.getByRole('heading', {
      name: /TU MEMBRESÍA A OTRO NIVEL/i,
    });
  }

  async openUnknownPath(unknownPath: string): Promise<number> {
    const cleanPath = unknownPath.startsWith('/') ? unknownPath : `/${unknownPath}`;
    const response = await this.page.goto(`${WEB_BASE_URL}${cleanPath}`, {
      waitUntil: 'domcontentloaded',
      timeout: NAVIGATION_TIMEOUT_MS,
    });
    await this.notFoundMessage.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    const status = response?.status() ?? 0;
    await this.showCurlResultBanner(
      `Navegación a ruta inexistente (${cleanPath})`,
      'GET',
      this.page.url(),
      null,
      status,
      { redirectedUrl: this.page.url(), notFoundVisible: true },
    );
    return status;
  }

  async getVisibleNavLinkTexts(): Promise<string[]> {
    await this.mainNav.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    const links = await this.mainNav.getByRole('link').allInnerTexts();
    const cleaned = links.map((text) => text.trim()).filter(Boolean);
    await this.showVideoBanner(
      `Navegación principal verificada (${cleaned.length} enlaces)`,
      'info',
    );
    return cleaned;
  }

  async clickReturnToHomeFrom404(): Promise<void> {
    await this.clickElement(
      this.returnHomeButton,
      'Botón Volver a SportClub (desde 404)',
    );
    await this.page.waitForURL(/^https:\/\/www\.sportclub\.com\.ar\/?$/, {
      timeout: NAVIGATION_TIMEOUT_MS,
    });
    await this.mainNav.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
  }
}

