import { ComponentFixture } from '@angular/core/testing';

/** Reads and uses a rendered component the way a user does: by its labels, roles and texts. */
export function pageOf(fixture: ComponentFixture<unknown>) {
  fixture.autoDetectChanges(); // Needed with zone.js. Without zone.js, Angular does this by itself.
  const root = fixture.nativeElement as HTMLElement;
  const all = <E extends Element>(selector: string) => Array.from(root.querySelectorAll<E>(selector));
  const textOf = (element: Element) => (element.textContent ?? '').trim();
  const texts = (selector: string) => all(selector).map(textOf).filter(Boolean);
  const must = <T>(found: T | null | undefined, what: string): T => {
    if (!found) throw new Error(`The page has no ${what}. It shows: ${textOf(root).slice(0, 200)}`);
    return found;
  };

  async function settle() {
    // whenStable() doesn't know the promises that the application awaits. They finish before the next task starts.
    await new Promise(resolve => setTimeout(resolve));
    // With zone.js, Angular looks for changes after every event in its zone. A mocked answer comes from outside.
    fixture.ngZone?.run(() => undefined);
    await fixture.whenStable();
  }

  const field = (label: string) =>
    (all<HTMLLabelElement>('label').find(element => textOf(element) === label)?.control ?? null) as HTMLInputElement | null;
  const button = (name: string) => all<HTMLButtonElement>('button').find(element => textOf(element) === name) ?? null;

  return {
    settle,
    field,
    button,
    text: () => textOf(root),
    heading: () => texts('h1')[0] ?? '',
    status: () => texts('[role=status]')[0] ?? '',
    alerts: () => texts('[role=alert]'),
    async type(label: string, value: string) {
      const input = must(field(label), `field "${label}"`);
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
      await settle();
    },
    async click(name: string) {
      must(button(name), `button "${name}"`).click();
      await settle();
    },
  };
}
