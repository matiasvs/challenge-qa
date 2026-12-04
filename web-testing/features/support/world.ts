import fs from 'node:fs';
import path from 'node:path';
import {
  IWorldOptions,
  ITestCaseHookParameter,
  World,
  setWorldConstructor,
} from '@cucumber/cucumber';
import {
  APIRequestContext,
  Browser,
  BrowserContext,
  Page,
  chromium,
  request,
} from 'playwright';
import { DEFAULT_VIEWPORT, WEB_BASE_URL } from './config';

export interface SedesApiCapture {
  readonly url: string;
  readonly method: string;
  readonly status: number;
  readonly total: number | null;
  readonly body: unknown;
}

export class CustomWorld extends World {
  public browser?: Browser;
  public context?: BrowserContext;
  public page?: Page;
  public apiContext?: APIRequestContext;
  public lastDocumentStatus?: number;
  public lastSedesApiCapture?: SedesApiCapture;

  constructor(options: IWorldOptions) {
    super(options);
  }

  public getPage(): Page {
    if (!this.page) {
      throw new Error('Playwright Page is not initialized. Ensure openBrowser() ran.');
    }
    return this.page;
  }

  public getApiContext(): APIRequestContext {
    if (!this.apiContext) {
      throw new Error('Playwright APIRequestContext is not initialized.');
    }
    return this.apiContext;
  }

  async openBrowser(): Promise<void> {
    if (this.browser || this.page) {
      return;
    }

    const videosTempDir = path.join(process.cwd(), 'videos-temp');
    fs.mkdirSync(videosTempDir, { recursive: true });

    this.browser = await chromium.launch({
      headless: process.env.HEADLESS !== 'false',
      slowMo: Number(process.env.SLOW_MO ?? 0),
      args: [
        '--no-sandbox',
        '--disable-dev-shm-usage',
        `--window-size=${DEFAULT_VIEWPORT.width},${DEFAULT_VIEWPORT.height}`,
      ],
    });

    this.context = await this.browser.newContext({
      baseURL: WEB_BASE_URL,
      ignoreHTTPSErrors: true,
      viewport: { ...DEFAULT_VIEWPORT },
      recordVideo: {
        dir: videosTempDir,
        size: { ...DEFAULT_VIEWPORT },
      },
    });

    this.page = await this.context.newPage();
  }

  async openApiContext(): Promise<void> {
    if (this.apiContext) {
      return;
    }
    this.apiContext = await request.newContext({
      baseURL: WEB_BASE_URL,
      ignoreHTTPSErrors: true,
    });
  }

  async closeApiContext(): Promise<void> {
    try {
      await this.apiContext?.dispose();
    } catch {
      // Ignore cleanup errors
    }
    this.apiContext = undefined;
  }

  async closeBrowser(scenario?: ITestCaseHookParameter): Promise<void> {
    let rawVideoPath: string | undefined;
    if (this.page) {
      try {
        // Flush final animation frames so the last HUD state renders cleanly into the .webm stream
        await this.page.evaluate(
          () =>
            new Promise<void>((resolve) => {
              requestAnimationFrame(() =>
                requestAnimationFrame(() => resolve()),
              );
            }),
        );
        rawVideoPath = await this.page.video()?.path();
      } catch {
        rawVideoPath = undefined;
      }
    }

    try {
      await this.page?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.page = undefined;

    try {
      await this.context?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.context = undefined;

    try {
      await this.browser?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.browser = undefined;

    if (rawVideoPath && fs.existsSync(rawVideoPath)) {
      let finalVideoPath = rawVideoPath;
      const featureUri = scenario?.pickle?.uri;
      const scenarioName = scenario?.pickle?.name;

      if (featureUri && scenarioName) {
        const featureDir = path.join(process.cwd(), path.dirname(featureUri));
        const featureBaseName = path.basename(featureUri, '.feature');
        const safeScenarioName = scenarioName
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9_-]+/g, '-')
          .replace(/-+/g, '-')
          .replace(/(^-|-$)/g, '');

        const scenarioVideosDir = path.join(featureDir, 'videos');
        fs.mkdirSync(scenarioVideosDir, { recursive: true });
        finalVideoPath = path.join(
          scenarioVideosDir,
          `${featureBaseName}-${safeScenarioName}.webm`,
        );
        fs.copyFileSync(rawVideoPath, finalVideoPath);
      }

      try {
        const videoBuffer = fs.readFileSync(finalVideoPath);
        await this.attach(videoBuffer, 'video/webm');
      } catch {
        // Ignore attach errors
      }
    }
  }
}

setWorldConstructor(CustomWorld);

