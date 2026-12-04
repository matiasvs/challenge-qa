import {
  After,
  Before,
  ITestCaseHookParameter,
  Status,
  setDefaultTimeout,
} from '@cucumber/cucumber';
import { CustomWorld } from './world';

setDefaultTimeout(60_000);

Before(async function (this: CustomWorld) {
  await this.openApiContext();
  await this.openBrowser();
});

After(async function (this: CustomWorld, scenario: ITestCaseHookParameter) {
  if (scenario.result?.status === Status.FAILED && this.page) {
    try {
      const screenshot = await this.page.screenshot({ fullPage: true });
      await this.attach(screenshot, 'image/png');
    } catch {
      // Ignore screenshot errors if browser crashed
    }
  }

  await this.closeApiContext();
  await this.closeBrowser(scenario);
});

