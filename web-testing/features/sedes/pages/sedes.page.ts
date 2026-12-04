import { Locator, Page, Response } from 'playwright';
import { BasePage } from '../../support/base.page';
import {
  DEFAULT_ELEMENT_TIMEOUT_MS,
  NAVIGATION_TIMEOUT_MS,
  SEDES_API_PATH_FRAGMENT,
  WEB_BASE_URL,
} from '../../support/config';
import { SedesApiCapture } from '../../support/world';

export type SedesCategoryName = 'Flex' | 'Plus' | 'Total' | 'Elite';

interface SedesPagingResponse {
  readonly status?: string;
  readonly response?: {
    readonly paging?: {
      readonly total?: number;
      readonly limit?: number;
      readonly offset?: number;
    };
    readonly results?: readonly unknown[];
  };
  readonly paging?: {
    readonly total?: number;
    readonly limit?: number;
    readonly offset?: number;
  };
  readonly data?: readonly unknown[];
}

export class SedesPage extends BasePage {
  readonly mainHeading: Locator;
  readonly searchInput: Locator;
  readonly categoryFilterButton: Locator;
  readonly categoryDialogHeading: Locator;
  readonly closeCategoryModalControl: Locator;
  readonly clearFiltersButton: Locator;

  constructor(page: Page) {
    super(page);
    this.mainHeading = page.getByRole('heading', { name: /Encontrá tu club/i });
    this.searchInput = page.getByPlaceholder('Buscar por zona o sede...');
    this.categoryFilterButton = page.getByRole('button', {
      name: /^Categoría/i,
    });
    this.categoryDialogHeading = page.getByRole('heading', {
      name: /Seleccioná tu categoría/i,
    });
    this.closeCategoryModalControl = page.getByText('×', { exact: true });
    this.clearFiltersButton = page.getByRole('button', {
      name: /Limpiar filtros/i,
    });
  }

  async openDirectly(): Promise<void> {
    await this.page.goto(`${WEB_BASE_URL}/sedes/`, {
      waitUntil: 'domcontentloaded',
      timeout: NAVIGATION_TIMEOUT_MS,
    });
    await this.mainHeading.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    await this.showVideoBanner('Directorio público de Sedes cargado (/sedes/)', 'info');
  }

  async waitForReady(): Promise<void> {
    await this.mainHeading.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    await this.searchInput.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
  }

  async selectCategory(categoryName: SedesCategoryName): Promise<void> {
    await this.clickElement(this.categoryFilterButton, 'Filtro Categoría');
    await this.categoryDialogHeading.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });

    const optionButton = this.page.getByRole('button', {
      name: categoryName,
      exact: true,
    });
    await this.clickElement(optionButton, `Categoría ${categoryName}`);
    await this.clickElement(
      this.closeCategoryModalControl,
      'Cerrar modal Categoría',
    );
    await this.categoryDialogHeading.waitFor({
      state: 'hidden',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
  }

  private async extractSedesCapture(response: Response): Promise<SedesApiCapture> {
    const url = response.url();
    const method = response.request().method();
    const status = response.status();
    let parsedBody: unknown = null;
    let total: number | null = null;

    try {
      const jsonBody = (await response.json()) as SedesPagingResponse;
      parsedBody = jsonBody;
      if (typeof jsonBody?.response?.paging?.total === 'number') {
        total = jsonBody.response.paging.total;
      } else if (Array.isArray(jsonBody?.response?.results)) {
        total = jsonBody.response.results.length;
      } else if (typeof jsonBody?.paging?.total === 'number') {
        total = jsonBody.paging.total;
      } else if (Array.isArray(jsonBody?.data)) {
        total = jsonBody.data.length;
      }
    } catch {
      parsedBody = await response.text().catch(() => '');
    }

    await this.showCurlResultBanner(
      'Consulta pública API Sedes',
      method,
      url,
      null,
      status,
      { total, status },
    );

    return { url, method, status, total, body: parsedBody };
  }

  async searchByZoneAndCaptureApi(query: string): Promise<SedesApiCapture> {
    const encodedQuery = encodeURIComponent(query).toLowerCase();
    const apiResponsePromise = this.page.waitForResponse(
      (res) => {
        const resUrl = res.url().toLowerCase();
        return (
          resUrl.includes(SEDES_API_PATH_FRAGMENT) &&
          res.request().method() === 'GET' &&
          (resUrl.includes(encodedQuery) || resUrl.includes(query.toLowerCase()))
        );
      },
      { timeout: NAVIGATION_TIMEOUT_MS },
    );

    await this.fillElement(
      this.searchInput,
      query,
      'Buscador por zona o sede',
    );

    const apiResponse = await apiResponsePromise;
    return this.extractSedesCapture(apiResponse);
  }

  async verifyBranchCardVisible(
    branchName: string,
    expectedSlug: string,
  ): Promise<string> {
    const branchLink = this.page.getByRole('link', {
      name: branchName,
      exact: true,
    });
    await branchLink.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    await branchLink.scrollIntoViewIfNeeded();
    const href = (await branchLink.getAttribute('href')) ?? '';
    await this.showVideoBanner(
      `Sede localizada: "${branchName}" (${href}) — slug esperado: ${expectedSlug}`,
      'info',
    );
    return href;
  }

  async openBranchByName(branchName: string, expectedSlug: string): Promise<void> {
    const branchLink = this.page.getByRole('link', {
      name: branchName,
      exact: true,
    });
    await this.clickElement(branchLink, `Sede ${branchName}`);
    await this.page.waitForURL(new RegExp(`/sedes/${expectedSlug}/?$`), {
      timeout: NAVIGATION_TIMEOUT_MS,
    });
  }

  async waitForClearFiltersVisible(): Promise<boolean> {
    await this.clearFiltersButton.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    await this.scrollAndAnnounce(
      this.clearFiltersButton,
      'Estado vacío: botón "Limpiar filtros" visible tras 0 resultados',
    );
    return this.clearFiltersButton.isVisible();
  }
}

