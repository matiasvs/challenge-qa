import { Then, When } from '@cucumber/cucumber';
import { expect } from 'chai';
import { CustomWorld } from '../../support/world';
import { HomePage } from '../pages/home.page';

When(
  'desplazo hasta el comparador comercial de planes',
  async function (this: CustomWorld) {
    const homePage = new HomePage(this.getPage());
    await homePage.scrollToPlansComparator();
  },
);

Then(
  'debo visualizar los planes {string}, {string} y {string}',
  async function (
    this: CustomWorld,
    planOne: string,
    planTwo: string,
    planThree: string,
  ) {
    const homePage = new HomePage(this.getPage());
    expect(await homePage.planPlusHeading.innerText()).to.contain(planOne);
    expect(await homePage.planFlexHeading.innerText()).to.contain(planTwo);
    expect(await homePage.planTotalHeading.innerText()).to.contain(planThree);
  },
);

Then(
  'el enlace de checkout del Plan Total mensual debe apuntar a {string}',
  async function (this: CustomWorld, expectedHrefFragment: string) {
    const homePage = new HomePage(this.getPage());
    const href = await homePage.waitForCheckoutLink(expectedHrefFragment);
    expect(href).to.contain(expectedHrefFragment);
  },
);

When(
  'cambio el selector de facturación a modalidad {string}',
  async function (this: CustomWorld, mode: string) {
    expect(mode).to.equal('Anual');
    const homePage = new HomePage(this.getPage());
    await homePage.switchToAnnualCycle();
  },
);

Then(
  'el precio anual visible del Plan Plus debe incluir {string}',
  async function (this: CustomWorld, expectedPriceText: string) {
    const homePage = new HomePage(this.getPage());
    const visible = await homePage.hasVisiblePriceText(expectedPriceText);
    expect(visible).to.equal(true);
  },
);

Then(
  'el enlace de checkout anual en una cuota del Plan Total debe apuntar a {string}',
  async function (this: CustomWorld, expectedHrefFragment: string) {
    const homePage = new HomePage(this.getPage());
    const href = await homePage.waitForCheckoutLink(expectedHrefFragment);
    expect(href).to.contain(expectedHrefFragment);
  },
);

Then(
  'debe habilitarse el enlace de 6 cuotas fijas hacia {string}',
  async function (this: CustomWorld, expectedHrefFragment: string) {
    const homePage = new HomePage(this.getPage());
    const href = await homePage.waitForCheckoutLink(expectedHrefFragment);
    expect(href).to.contain(expectedHrefFragment);
  },
);

Then(
  'el Plan Flex anual no debe exponer enlace de 6 cuotas fijas hacia {string}',
  async function (this: CustomWorld, forbiddenHrefFragment: string) {
    const homePage = new HomePage(this.getPage());
    const linkCount = await homePage.countCheckoutLinks(forbiddenHrefFragment);
    expect(linkCount).to.equal(0);
  },
);

