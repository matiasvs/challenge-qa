import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from 'chai';
import { CustomWorld } from '../../support/world';
import { ComerciosFormAudit, ComerciosPage } from '../pages/comercios.page';

let lastFormAudit: ComerciosFormAudit | undefined;

Given(
  'que ingreso a la página pública de adhesión de comercios',
  async function (this: CustomWorld) {
    lastFormAudit = undefined;
    const comerciosPage = new ComerciosPage(this.getPage());
    await comerciosPage.open();
    expect(this.getPage().url()).to.match(/\/comercios\/?/);
  },
);

When(
  'desplazo hasta el formulario de contacto comercial',
  async function (this: CustomWorld) {
    const comerciosPage = new ComerciosPage(this.getPage());
    await comerciosPage.scrollToAdhesionForm();
    lastFormAudit = await comerciosPage.auditFormReadOnly();

    await this.attach(JSON.stringify(lastFormAudit, null, 2), 'application/json');
  },
);

Then(
  'el formulario debe ser visible con al menos {int} campos editables sin realizar envío',
  async function (this: CustomWorld, minVisibleInputs: number) {
    expect(lastFormAudit).to.not.equal(undefined);
    expect(lastFormAudit?.formVisible).to.equal(true);
    expect(lastFormAudit?.visibleInputCount ?? 0).to.be.at.least(
      minVisibleInputs,
    );
  },
);

Then(
  'debe incluir un campo de correo electrónico, al menos {int} campo obligatorio y un botón de acción visible',
  async function (this: CustomWorld, minRequiredInputs: number) {
    expect(lastFormAudit).to.not.equal(undefined);
    expect(lastFormAudit?.emailInputPresent).to.equal(true);
    expect(lastFormAudit?.requiredInputCount ?? 0).to.be.at.least(
      minRequiredInputs,
    );
    expect(lastFormAudit?.submitButtonVisible).to.equal(true);
  },
);

