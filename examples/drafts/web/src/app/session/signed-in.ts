import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Session } from './session';

/** Sends people who aren't signed in to the sign-in page, and remembers where they wanted to go. */
export const signedIn: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  return (
    (await inject(Session).isSignedIn()) ||
    router.createUrlTree(['/sign-in'], { queryParams: { next: state.url } })
  );
};
