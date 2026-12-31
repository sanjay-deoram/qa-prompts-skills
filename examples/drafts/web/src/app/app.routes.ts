import { Routes } from '@angular/router';
import { DraftPage } from './drafts/draft-page';
import { signedIn } from './session/signed-in';
import { SignInPage } from './session/sign-in-page';

export const routes: Routes = [
  { path: 'sign-in', component: SignInPage, title: 'Sign in' },
  { path: 'drafts/new', component: DraftPage, title: 'New draft', canActivate: [signedIn] },
  { path: 'drafts/:id', component: DraftPage, title: 'Draft', canActivate: [signedIn] },
  { path: '**', redirectTo: 'drafts/new' },
];
