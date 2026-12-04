import { Locator, Page } from 'playwright';
import { BasePage } from '../../support/base.page';
import {
  DEFAULT_ELEMENT_TIMEOUT_MS,
  NAVIGATION_TIMEOUT_MS,
  WEB_BASE_URL,
} from '../../support/config';

export interface SedeDetailSnapshot {
  readonly titleText: string;
  readonly categoryVisible: boolean;
  readonly addressVisible: boolean;
  readonly serviciosVisible: boolean;
  readonly actividadesVisible: boolean;
  readonly infoClubVisible: boolean;
  readonly mapIframeAttached: boolean;
}

export class SedeDetailPage extends BasePage {
  readonly serviciosSection: Locator;
  readonly actividadesSection: Locator;
  readonly infoClubSection: Locator;
  readonly comoLlegarMapIframe: Locator;

  constructor(page: Page) {
    super(page);
    this.serviciosSection = page.getByRole('heading', {
      name: 'Servicios',
      exact: true,
    });
    this.actividadesSection = page.getByRole('heading', {
      name: 'Actividades',
      exact: true,
    });
    this.infoClubSection = page.getByRole('heading', {
      name: /Información del Club/i,
    });
    this.comoLlegarMapIframe = page.locator('iframe[title="map sede"]');
  }

  async openBySlug(slug: string): Promise<void> {
    await this.page.goto(`${WEB_BASE_URL}/sedes/${slug}/`, {
      waitUntil: 'domcontentloaded',
      timeout: NAVIGATION_TIMEOUT_MS,
    });
  }

  async collectBranchDetails(
    expectedTitleText: string,
    expectedCategory: string,
    expectedAddressFragment: string,
  ): Promise<SedeDetailSnapshot> {
    const titleHeading = this.page.getByRole('heading', {
      level: 1,
      name: new RegExp(expectedTitleText, 'i'),
    });
    await titleHeading.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    await this.showVideoBanner(
      `Ficha de sede cargada: ${expectedTitleText}`,
      'info',
    );

    const categoryBadge = this.page
      .getByText(expectedCategory, { exact: true })
      .first();
    await categoryBadge.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });

    const addressHeading = this.page.getByRole('heading', {
      level: 2,
      name: new RegExp(expectedAddressFragment, 'i'),
    });
    await addressHeading.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });

    await this.scrollAndAnnounce(
      this.serviciosSection,
      'Validando sección "Servicios" de la sede',
    );
    await this.scrollAndAnnounce(
      this.actividadesSection,
      'Validando sección "Actividades" de la sede',
    );
    await this.scrollAndAnnounce(
      this.infoClubSection,
      'Validando "Información del Club" y mapa embebido',
    );
    await this.comoLlegarMapIframe.waitFor({
      state: 'attached',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });

    return {
      titleText: (await titleHeading.innerText()).trim(),
      categoryVisible: await categoryBadge.isVisible(),
      addressVisible: await addressHeading.isVisible(),
      serviciosVisible: await this.serviciosSection.isVisible(),
      actividadesVisible: await this.actividadesSection.isVisible(),
      infoClubVisible: await this.infoClubSection.isVisible(),
      mapIframeAttached: (await this.comoLlegarMapIframe.count()) > 0,
    };
  }
}

