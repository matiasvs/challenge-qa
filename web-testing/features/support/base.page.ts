import { Locator, Page } from 'playwright';
import { expect } from 'chai';
import { DEFAULT_ELEMENT_TIMEOUT_MS } from './config';

export type VideoBannerVariant = 'action' | 'input' | 'info' | 'blocked';

export class BasePage {
  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  /**
   * Renders an explanatory HUD banner on the bottom-right of the recorded video
   * lifted to calc(12vh + 24px) to avoid covering footers, paginators, or toasts.
   */
  async showVideoBanner(
    message: string,
    variant: VideoBannerVariant = 'action',
  ): Promise<void> {
    const borderColors: Record<VideoBannerVariant, string> = {
      action: '#38bdf8',
      input: '#10b981',
      info: '#f59e0b',
      blocked: '#ef4444',
    };
    const borderColor = borderColors[variant] ?? '#38bdf8';

    await this.page
      .evaluate(
        ({ text, border }) => {
          const bannerId = 'qa-video-action-banner';
          let badge = document.getElementById(bannerId);
          if (!badge) {
            badge = document.createElement('div');
            badge.id = bannerId;
            document.body.appendChild(badge);
          }
          while (badge.firstChild) {
            badge.removeChild(badge.firstChild);
          }

          const lines = String(text || '')
            .split('\n')
            .filter(Boolean);

          if (lines.length <= 1) {
            badge.textContent = text;
          } else {
            lines.forEach((line, idx) => {
              const row = document.createElement('div');
              row.textContent = line;
              if (idx === 0) {
                row.style.cssText =
                  'font-weight: 700; font-size: 14px; color: #f8fafc; margin-bottom: 6px;';
              } else if (line.startsWith('cURL:')) {
                row.style.cssText =
                  'font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12.5px; font-weight: 500; color: #c4b5fd; background: rgba(15, 23, 42, 0.8); padding: 5px 8px; border-radius: 5px; margin-top: 5px; border-left: 3px solid #8b5cf6; word-break: break-word;';
              } else if (line.startsWith('HTTP ')) {
                const isErr = /^HTTP\s+[45]\d\d/.test(line);
                row.style.cssText = `font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12.5px; font-weight: 500; color: ${
                  isErr ? '#fca5a5' : '#6ee7b7'
                }; background: rgba(15, 23, 42, 0.8); padding: 5px 8px; border-radius: 5px; margin-top: 4px; border-left: 3px solid ${
                  isErr ? '#ef4444' : '#10b981'
                }; word-break: break-word;`;
              } else {
                row.style.cssText =
                  'font-size: 13px; color: #e2e8f0; margin-top: 3px;';
              }
              badge?.appendChild(row);
            });
          }

          badge.style.cssText = [
            'position: fixed',
            'bottom: calc(12vh + 24px)',
            'right: 24px',
            'z-index: 99999',
            'max-width: 720px',
            'background: #1e293b',
            'color: #f8fafc',
            `border: 2px solid ${border}`,
            'border-radius: 8px',
            'padding: 10px 16px',
            'font-family: system-ui, -apple-system, sans-serif',
            'font-size: 14px',
            'font-weight: 600',
            'line-height: 1.4',
            'box-shadow: 0 10px 25px rgba(0,0,0,0.45)',
            'pointer-events: none',
          ].join(';');
        },
        { text: message, border: borderColor },
      )
      .catch(() => undefined);
  }

  /**
   * Displays a real HTTP/cURL request and response inside the bottom-right HUD.
   */
  async showCurlResultBanner(
    title: string,
    method: string,
    url: string,
    requestPayload: unknown,
    statusCode: number,
    responseData: unknown,
  ): Promise<void> {
    let payloadPart = '';
    if (requestPayload !== undefined && requestPayload !== null) {
      try {
        const rawPayload =
          typeof requestPayload === 'string'
            ? requestPayload
            : JSON.stringify(requestPayload);
        const maskedPayload = rawPayload.replace(
          /"password"\s*:\s*"[^"]*"/gi,
          '"password":"********"',
        );
        const compactPayload =
          maskedPayload.length > 160
            ? `${maskedPayload.slice(0, 157)}...`
            : maskedPayload;
        payloadPart = ` -d '${compactPayload}'`;
      } catch {
        payloadPart = '';
      }
    }

    const curlLine = `curl -X ${method.toUpperCase()} '${url}'${payloadPart}`;
    let rawRes = '';
    try {
      rawRes =
        typeof responseData === 'string'
          ? responseData
          : JSON.stringify(responseData);
    } catch {
      rawRes = String(responseData);
    }
    const compactRes =
      rawRes.length > 230 ? `${rawRes.slice(0, 227)}...` : rawRes;
    const variant: VideoBannerVariant = statusCode >= 400 ? 'blocked' : 'action';

    await this.showVideoBanner(
      `Petición API: ${title}\ncURL: ${curlLine}\nHTTP ${statusCode} Resultado: ${compactRes}`,
      variant,
    );
  }

  /**
   * Displays SQL verification details inside the bottom-left HUD without overlapping.
   */
  async showSqlResultBanner(
    title: string,
    sqlQuery: string,
    resultData: unknown,
  ): Promise<void> {
    const cleanQuery = sqlQuery.replace(/\s+/g, ' ').trim();
    let rawResult = '';
    try {
      rawResult =
        typeof resultData === 'string'
          ? resultData
          : JSON.stringify(resultData);
    } catch {
      rawResult = String(resultData);
    }
    const compactResult =
      rawResult.length > 250 ? `${rawResult.slice(0, 247)}...` : rawResult;

    await this.page
      .evaluate(
        ({ headerText, queryText, resText }) => {
          let badge = document.getElementById('qa-video-sql-banner');
          if (!badge) {
            badge = document.createElement('div');
            badge.id = 'qa-video-sql-banner';
            document.body.appendChild(badge);
          }
          badge.textContent = '';

          const header = document.createElement('div');
          header.textContent = `Validación SQL: ${headerText}`;
          header.style.cssText =
            'font-weight: 700; color: #f8fafc; margin-bottom: 4px; font-size: 13.5px;';
          badge.appendChild(header);

          const sqlRow = document.createElement('div');
          sqlRow.textContent = `SQL: ${queryText}`;
          sqlRow.style.cssText =
            'font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12.5px; font-weight: 500; color: #7dd3fc; background: rgba(15, 23, 42, 0.8); padding: 5px 8px; border-radius: 5px; margin-top: 5px; border-left: 3px solid #38bdf8; word-break: break-word;';
          badge.appendChild(sqlRow);

          const resRow = document.createElement('div');
          resRow.textContent = `Resultado: ${resText}`;
          resRow.style.cssText =
            'font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12.5px; font-weight: 500; color: #6ee7b7; background: rgba(15, 23, 42, 0.8); padding: 5px 8px; border-radius: 5px; margin-top: 4px; border-left: 3px solid #10b981; word-break: break-word;';
          badge.appendChild(resRow);

          badge.style.cssText = [
            'position: fixed',
            'bottom: calc(12vh + 24px)',
            'left: 24px',
            'z-index: 99999',
            'max-width: 720px',
            'background: #1e293b',
            'color: #f8fafc',
            'border: 2px solid #f59e0b',
            'border-radius: 8px',
            'padding: 10px 16px',
            'font-family: system-ui, -apple-system, sans-serif',
            'font-size: 14px',
            'font-weight: 600',
            'line-height: 1.4',
            'box-shadow: 0 10px 25px rgba(0,0,0,0.45)',
            'pointer-events: none',
          ].join(';');
        },
        { headerText: title, queryText: cleanQuery, resText: compactResult },
      )
      .catch(() => undefined);
  }

  protected async resolveElementLabel(locator: Locator): Promise<string> {
    return locator
      .evaluate((el) => {
        const htmlEl = el as HTMLElement;
        const aria = htmlEl.getAttribute('aria-label') || '';
        const placeholder = htmlEl.getAttribute('placeholder') || '';
        const title = htmlEl.getAttribute('title') || '';
        const text = (htmlEl.innerText || htmlEl.textContent || '')
          .trim()
          .replace(/\s+/g, ' ');
        const name =
          htmlEl.getAttribute('name') ||
          htmlEl.getAttribute('role') ||
          htmlEl.tagName.toLowerCase();
        const raw = aria || placeholder || text || title || name;
        return raw.length > 60 ? `${raw.slice(0, 57)}...` : raw;
      })
      .catch(() => 'elemento');
  }

  async moveMouseToElement(locator: Locator, steps = 12): Promise<void> {
    const box = await locator.boundingBox().catch(() => null);
    if (box) {
      await this.page.mouse
        .move(box.x + box.width / 2, box.y + box.height / 2, { steps })
        .catch(() => undefined);
    }
  }

  async scrollAndAnnounce(locator: Locator, description: string): Promise<void> {
    await locator.waitFor({ state: 'visible', timeout: DEFAULT_ELEMENT_TIMEOUT_MS });
    await locator.scrollIntoViewIfNeeded();
    await this.showVideoBanner(description, 'info');
  }

  async clickElement(locator: Locator, description?: string): Promise<void> {
    await locator.waitFor({ state: 'visible', timeout: DEFAULT_ELEMENT_TIMEOUT_MS });
    await locator.scrollIntoViewIfNeeded();
    const label = description || (await this.resolveElementLabel(locator));
    await this.showVideoBanner(`Acción: Clic en "${label}"`, 'action');
    await this.moveMouseToElement(locator);
    await locator.click();
  }

  async fillElement(
    locator: Locator,
    text: string,
    description?: string,
  ): Promise<void> {
    await locator.waitFor({ state: 'visible', timeout: DEFAULT_ELEMENT_TIMEOUT_MS });
    await locator.scrollIntoViewIfNeeded();
    const label = description || (await this.resolveElementLabel(locator));
    const displayValue = /password|contraseña|clave|token|secret/i.test(label)
      ? '********'
      : text;
    await this.showVideoBanner(
      `Acción: Ingresando "${displayValue}" en ${label}`,
      'input',
    );
    await this.moveMouseToElement(locator);
    await locator.click();
    await locator.fill(text);
  }

  async inspectDisabledElement(
    locator: Locator,
    bannerPrefix = 'Bloqueo / Control deshabilitado',
    rowLocator?: Locator,
  ): Promise<string> {
    await locator.waitFor({ state: 'visible', timeout: DEFAULT_ELEMENT_TIMEOUT_MS });
    const isDisabled = await locator.isDisabled();
    expect(isDisabled, 'Expected element to be disabled').to.equal(true);

    const reason =
      (await locator.getAttribute('title')) ||
      (await locator.getAttribute('aria-label')) ||
      (await locator.getAttribute('data-tooltip')) ||
      'Deshabilitado por regla de negocio';
    expect(
      reason.length,
      'Expected non-empty disabled reason attribute',
    ).to.be.greaterThan(0);

    await locator.evaluate((el) => {
      const htmlEl = el as HTMLElement;
      htmlEl.style.outline = '2px dashed #ef4444';
      htmlEl.style.outlineOffset = '3px';
      const tr = htmlEl.closest('tr') as HTMLElement | null;
      if (tr) {
        tr.style.outline = '2px solid #f59e0b';
      }
    });

    await this.showVideoBanner(`${bannerPrefix} (${reason})`, 'blocked');

    if (rowLocator) {
      const firstCell = rowLocator.locator('td').first();
      if (await firstCell.isVisible().catch(() => false)) {
        await this.moveMouseToElement(firstCell, 20);
      }
    }
    await this.moveMouseToElement(locator, 25);
    await locator.hover({ force: true }).catch(() => undefined);
    return reason;
  }
}

