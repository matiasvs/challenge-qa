import { Locator, Page } from 'playwright';
import { BasePage } from '../../support/base.page';
import {
  DEFAULT_ELEMENT_TIMEOUT_MS,
  NAVIGATION_TIMEOUT_MS,
  WEB_BASE_URL,
} from '../../support/config';

export interface ComerciosFormAudit {
  readonly formVisible: boolean;
  readonly visibleInputCount: number;
  readonly requiredInputCount: number;
  readonly emailInputPresent: boolean;
  readonly submitButtonVisible: boolean;
}

export class ComerciosPage extends BasePage {
  readonly quieroSerParteCta: Locator;
  readonly contactForm: Locator;
  readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);
    this.quieroSerParteCta = page
      .getByRole('link', { name: /QUIERO SER PARTE/i })
      .or(page.getByRole('button', { name: /QUIERO SER PARTE/i }))
      .first();
    this.contactForm = page.locator('form').first();
    this.submitButton = page
      .locator('form button[type="submit"], form button')
      .first();
  }

  async open(): Promise<void> {
    await this.page.goto(`${WEB_BASE_URL}/comercios/`, {
      waitUntil: 'domcontentloaded',
      timeout: NAVIGATION_TIMEOUT_MS,
    });
    await this.contactForm.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });
    await this.showVideoBanner(
      'Página pública B2B "/comercios/" cargada (modo solo lectura)',
      'info',
    );
  }

  async scrollToAdhesionForm(): Promise<void> {
    if (await this.quieroSerParteCta.isVisible().catch(() => false)) {
      await this.clickElement(this.quieroSerParteCta, 'CTA QUIERO SER PARTE');
    }
    await this.scrollAndAnnounce(
      this.contactForm,
      'Inspeccionando formulario #form en modo solo lectura (sin envío)',
    );
  }

  async auditFormReadOnly(): Promise<ComerciosFormAudit> {
    await this.contactForm.waitFor({
      state: 'visible',
      timeout: DEFAULT_ELEMENT_TIMEOUT_MS,
    });

    const stats = await this.contactForm.evaluate((formEl) => {
      const inputs = Array.from(
        formEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
          'input:not([type="hidden"]), textarea',
        ),
      );
      const visibleInputs = inputs.filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
      const requiredInputs = inputs.filter((el) => el.hasAttribute('required'));
      const hasEmail = inputs.some(
        (el) =>
          el instanceof HTMLInputElement &&
          (el.type === 'email' || /mail|correo/i.test(el.placeholder || '')),
      );
      return {
        visibleInputCount: visibleInputs.length,
        requiredInputCount: requiredInputs.length,
        emailInputPresent: hasEmail,
      };
    });

    const submitVisible = await this.submitButton.isVisible().catch(() => false);
    await this.showVideoBanner(
      `Auditoría #form (solo lectura): ${stats.visibleInputCount} campos visibles, ${stats.requiredInputCount} obligatorios`,
      'info',
    );

    return {
      formVisible: await this.contactForm.isVisible(),
      visibleInputCount: stats.visibleInputCount,
      requiredInputCount: stats.requiredInputCount,
      emailInputPresent: stats.emailInputPresent,
      submitButtonVisible: submitVisible,
    };
  }
}

