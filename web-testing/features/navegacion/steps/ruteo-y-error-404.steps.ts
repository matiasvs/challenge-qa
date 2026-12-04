import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from 'chai';
import { CustomWorld } from '../../support/world';
import { NavigationPage } from '../pages/navigation.page';

Then(
  'el documento principal de la Home debe responder con estado HTTP {int}',
  async function (this: CustomWorld, expectedStatus: number) {
    expect(this.lastDocumentStatus).to.equal(expectedStatus);
  },
);

Then(
  'la barra de navegación principal debe mostrar enlaces activos incluyendo {string}',
  async function (this: CustomWorld, expectedLinkText: string) {
    const navigationPage = new NavigationPage(this.getPage());
    const navLinks = await navigationPage.getVisibleNavLinkTexts();
    expect(navLinks.length).to.be.greaterThan(0);

    const hasExpected = navLinks.some((text) =>
      text.toLowerCase().includes(expectedLinkText.toLowerCase()),
    );
    expect(
      hasExpected,
      `Expected nav links (${navLinks.join(', ')}) to include "${expectedLinkText}"`,
    ).to.equal(true);

    await this.attach(
      JSON.stringify({ navLinks }, null, 2),
      'application/json',
    );
  },
);

Given(
  'que navego a la ruta pública inexistente {string}',
  async function (this: CustomWorld, unknownPath: string) {
    const navigationPage = new NavigationPage(this.getPage());
    this.lastDocumentStatus = await navigationPage.openUnknownPath(unknownPath);
  },
);

Then(
  'debo visualizar el mensaje de error de página no encontrada',
  async function (this: CustomWorld) {
    const navigationPage = new NavigationPage(this.getPage());
    expect(await navigationPage.notFoundMessage.isVisible()).to.equal(true);
    expect(this.getPage().url()).to.match(/\/404\/?$|pagina-inexistente-qa-404/);
  },
);

When(
  'presiono el botón para volver al inicio de SportClub',
  async function (this: CustomWorld) {
    const navigationPage = new NavigationPage(this.getPage());
    await navigationPage.clickReturnToHomeFrom404();
  },
);

Then(
  'debo regresar a la landing principal de SportClub',
  async function (this: CustomWorld) {
    expect(this.getPage().url()).to.match(
      /^https:\/\/www\.sportclub\.com\.ar\/?$/,
    );
  },
);

