import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Session } from '../session/session';
import { Draft, DraftClient } from './draft-client';

@Component({
  selector: 'app-draft-page',
  imports: [ReactiveFormsModule],
  templateUrl: './draft-page.html',
})
export class DraftPage {
  private readonly client = inject(DraftClient);
  private readonly router = inject(Router);
  /** The id in the address. A new draft has none. */
  readonly id = input<string>();
  protected readonly canEdit = inject(Session).canEdit;
  protected readonly draft = signal<Draft | null>(null);
  protected readonly saving = signal(false);
  protected readonly message = signal('');
  protected readonly error = signal('');
  protected readonly quantity = new FormControl(1, {
    nonNullable: true,
    validators: [Validators.required, Validators.min(1), Validators.max(100)],
  });

  constructor() {
    effect(() => void this.load(this.id()));
  }

  private async load(id: string | undefined): Promise<void> {
    if (!id) return;
    try {
      this.show(await this.client.read(id));
    } catch {
      this.error.set("The draft can't be shown. Try again later.");
    }
  }

  protected async save(): Promise<void> {
    if (this.quantity.invalid || this.saving()) return;
    this.saving.set(true);
    this.message.set('');
    this.error.set('');
    try {
      const draft = this.draft();
      if (draft) {
        this.show(await this.client.save(draft, this.quantity.value));
        this.message.set('Saved');
      } else {
        const created = await this.client.create(this.quantity.value);
        await this.router.navigate(['/drafts', created.id]);
      }
    } catch (error) {
      // What the user typed stays in the form in both cases.
      this.error.set(
        error instanceof HttpErrorResponse && error.status === 409
          ? 'Not saved. Someone else changed this draft. Reload the page to see the change.'
          : 'Not saved. Check your connection and try again.',
      );
    } finally {
      this.saving.set(false);
    }
  }

  private show(draft: Draft): void {
    this.draft.set(draft);
    this.quantity.setValue(draft.quantity);
  }
}
