import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { onTestFinished, vi } from 'vitest';
import { routes } from '../app/app.routes';
import { pageOf } from './page';

/**
 * Opens an address of the application with its real routes, guards, services and components.
 * Only the server is replaced: it knows this user, and the test answers every other request.
 */
export async function openPage(address: string, user: { role: 'editor' | 'reader' } | null) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(),
      provideHttpClientTesting(),
    ],
  });
  const server = TestBed.inject(HttpTestingController);
  // A request that the test didn't expect is a fault. Angular runs the test files of a project together,
  // so an afterEach() in this shared file would work for the first of them only.
  onTestFinished(() => server.verify());
  const app = await RouterTestingHarness.create();

  // The page opens only after the guard has its answer, so waiting for a stable page here would never end.
  const opened = app.navigateByUrl(address);
  const session = await vi.waitFor(() => server.expectOne({ method: 'GET', url: '/api/session' }));
  if (user) session.flush({ user: 'made-up', role: user.role });
  else session.flush(null, { status: 401, statusText: 'Unauthorized' });
  await opened;

  const page = pageOf(app.fixture);
  await page.settle();
  return { ...page, server, address: () => TestBed.inject(Router).url };
}
