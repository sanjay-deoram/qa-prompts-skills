import type { Locator, Page } from '@playwright/test';

/** Knows how to find and use the draft page. What must be true is checked in the tests. */
export class DraftPage {
  readonly quantity: Locator;
  readonly save: Locator;
  readonly status: Locator;
  readonly alert: Locator;

  constructor(private readonly page: Page) {
    this.quantity = page.getByRole('spinbutton', { name: 'Quantity' });
    this.save = page.getByRole('button', { name: 'Save' });
    this.status = page.getByRole('status');
    this.alert = page.getByRole('alert');
  }

  async open(id = 'new') {
    await this.page.goto(`/drafts/${id}`);
  }

  async saveQuantity(quantity: number) {
    await this.quantity.fill(String(quantity));
    await this.save.click();
  }
}
