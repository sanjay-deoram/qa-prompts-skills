import { Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Session } from './session';

@Component({
  selector: 'app-sign-in-page',
  imports: [ReactiveFormsModule],
  template: `
    <h1>Sign in</h1>
    <form [formGroup]="form" (ngSubmit)="signIn()">
      <label for="user">User name</label>
      <input id="user" formControlName="user" autocomplete="username" />
      <label for="password">Password</label>
      <input id="password" type="password" formControlName="password" autocomplete="current-password" />
      <button [disabled]="form.invalid">Sign in</button>
    </form>
    @if (refused()) {
      <p role="alert">The user name or password is wrong</p>
    }
  `,
})
export class SignInPage {
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  /** The page that the user wanted to open, from the address. */
  readonly next = input<string>();
  protected readonly refused = signal(false);
  protected readonly form = new FormGroup({
    user: new FormControl('', { nonNullable: true, validators: Validators.required }),
    password: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });

  protected async signIn(): Promise<void> {
    const { user, password } = this.form.getRawValue();
    try {
      await this.session.signIn(user, password);
    } catch {
      this.refused.set(true);
      return;
    }
    await this.router.navigateByUrl(this.next() ?? '/');
  }
}
