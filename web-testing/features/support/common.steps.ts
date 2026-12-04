import { Given } from '@cucumber/cucumber';
import { expect } from 'chai';
import { CustomWorld } from './world';
import { HomePage } from '../planes/pages/home.page';

Given(
  'que abro la landing pública de SportClub',
  async function (this: CustomWorld) {
    const homePage = new HomePage(this.getPage());
    const status = await homePage.open();
    this.lastDocumentStatus = status;

    expect(this.getPage().url()).to.match(
      /^https:\/\/www\.sportclub\.com\.ar\/?$/,
    );

    await this.attach(
      JSON.stringify(
        {
          event: 'open_home',
          url: this.getPage().url(),
          httpStatus: status,
        },
        null,
        2,
      ),
      'application/json',
    );
  },
);

