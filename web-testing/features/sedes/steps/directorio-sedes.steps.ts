import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from 'chai';
import { CustomWorld } from '../../support/world';
import { HomePage } from '../../planes/pages/home.page';
import { SedesCategoryName, SedesPage } from '../pages/sedes.page';

const VALID_CATEGORIES: readonly SedesCategoryName[] = [
  'Flex',
  'Plus',
  'Total',
  'Elite',
];

function parseCategory(raw: string): SedesCategoryName {
  if ((VALID_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as SedesCategoryName;
  }
  throw new Error(`Categoría de sede no soportada: ${raw}`);
}

Given(
  'que ingreso directamente al directorio público de sedes',
  async function (this: CustomWorld) {
    const sedesPage = new SedesPage(this.getPage());
    await sedesPage.openDirectly();
  },
);

When(
  'navego al directorio público de sedes desde el menú principal',
  async function (this: CustomWorld) {
    const homePage = new HomePage(this.getPage());
    await homePage.goToSedesDirectory();
    const sedesPage = new SedesPage(this.getPage());
    await sedesPage.waitForReady();
  },
);

When(
  'selecciono la categoría {string} en el filtro de sedes',
  async function (this: CustomWorld, category: string) {
    const sedesPage = new SedesPage(this.getPage());
    await sedesPage.selectCategory(parseCategory(category));
  },
);

When(
  'busco sedes con el texto {string} capturando la respuesta de la API',
  async function (this: CustomWorld, query: string) {
    const sedesPage = new SedesPage(this.getPage());
    const capture = await sedesPage.searchByZoneAndCaptureApi(query);
    this.lastSedesApiCapture = capture;

    await this.attach(
      JSON.stringify(
        {
          request: { method: capture.method, url: capture.url, query },
          response: { status: capture.status, total: capture.total },
        },
        null,
        2,
      ),
      'application/json',
    );
  },
);

Then(
  'la API pública de sedes debe responder con estado HTTP {int} y al menos {int} resultado',
  async function (
    this: CustomWorld,
    expectedStatus: number,
    minCount: number,
  ) {
    expect(this.lastSedesApiCapture).to.not.equal(undefined);
    expect(this.lastSedesApiCapture?.status).to.equal(expectedStatus);
    expect(this.lastSedesApiCapture?.total ?? 0).to.be.at.least(minCount);
  },
);

Then(
  'la API pública de sedes debe responder con estado HTTP {int} y {int} resultados',
  async function (
    this: CustomWorld,
    expectedStatus: number,
    expectedTotal: number,
  ) {
    expect(this.lastSedesApiCapture).to.not.equal(undefined);
    expect(this.lastSedesApiCapture?.status).to.equal(expectedStatus);
    expect(this.lastSedesApiCapture?.total).to.equal(expectedTotal);
  },
);

Then(
  'debo visualizar la sede {string} apuntando al slug {string}',
  async function (
    this: CustomWorld,
    branchName: string,
    expectedSlug: string,
  ) {
    const sedesPage = new SedesPage(this.getPage());
    const href = await sedesPage.verifyBranchCardVisible(
      branchName,
      expectedSlug,
    );
    expect(href).to.match(new RegExp(`/sedes/${expectedSlug}/?$`));
  },
);

Then(
  'debe permanecer visible el botón para limpiar filtros',
  async function (this: CustomWorld) {
    const sedesPage = new SedesPage(this.getPage());
    const isVisible = await sedesPage.waitForClearFiltersVisible();
    expect(isVisible).to.equal(true);
  },
);

