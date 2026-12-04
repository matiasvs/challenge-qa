import { Then, When } from '@cucumber/cucumber';
import { expect } from 'chai';
import { CustomWorld } from '../../support/world';
import { SedesPage } from '../pages/sedes.page';
import {
  SedeDetailPage,
  SedeDetailSnapshot,
} from '../pages/sede-detail.page';

let lastSedeSnapshot: SedeDetailSnapshot | undefined;

When(
  'abro la ficha de la sede {string} con slug {string}',
  async function (
    this: CustomWorld,
    branchName: string,
    expectedSlug: string,
  ) {
    lastSedeSnapshot = undefined;
    const sedesPage = new SedesPage(this.getPage());
    await sedesPage.openBranchByName(branchName, expectedSlug);
    expect(this.getPage().url()).to.match(
      new RegExp(`/sedes/${expectedSlug}/?$`),
    );
  },
);

Then(
  'la ficha debe mostrar el título {string}, la categoría {string} y la dirección {string}',
  async function (
    this: CustomWorld,
    expectedTitle: string,
    expectedCategory: string,
    expectedAddress: string,
  ) {
    const detailPage = new SedeDetailPage(this.getPage());
    const snapshot = await detailPage.collectBranchDetails(
      expectedTitle,
      expectedCategory,
      expectedAddress,
    );
    lastSedeSnapshot = snapshot;

    expect(snapshot.titleText.toUpperCase()).to.contain(
      expectedTitle.toUpperCase(),
    );
    expect(snapshot.categoryVisible).to.equal(true);
    expect(snapshot.addressVisible).to.equal(true);

    await this.attach(JSON.stringify(snapshot, null, 2), 'application/json');
  },
);

Then(
  'deben estar visibles las secciones Servicios, Actividades, Información del Club y el mapa embebido',
  async function (this: CustomWorld) {
    expect(lastSedeSnapshot).to.not.equal(undefined);
    expect(lastSedeSnapshot?.serviciosVisible).to.equal(true);
    expect(lastSedeSnapshot?.actividadesVisible).to.equal(true);
    expect(lastSedeSnapshot?.infoClubVisible).to.equal(true);
    expect(lastSedeSnapshot?.mapIframeAttached).to.equal(true);
  },
);

