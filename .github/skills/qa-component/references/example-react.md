# Example: a form in React

Checked with React 19.3, Vite 8.4 and Playwright 1.66. The test runs in a real browser, so it needs no simulated page.

The requirement: a quantity outside 1 to 100 shows a message when the user leaves the field. Correcting it removes the message and lets the user save.

```text
/qa-component Test the quantity form in our React project. An invalid quantity shows a message
when the user leaves the field, and correcting it lets them save.
```

`src/QuantityForm.tsx` is the code under test:

```tsx
import { useState } from 'react';

export function QuantityForm({ onSave }: { onSave: (quantity: number) => void }) {
  const [text, setText] = useState('10');
  const [touched, setTouched] = useState(false);
  const quantity = Number(text);
  const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= 100;

  return (
    <form onSubmit={event => { event.preventDefault(); onSave(quantity); }}>
      <label htmlFor="quantity">Quantity</label>
      <input id="quantity" type="number" value={text}
        onChange={event => setText(event.target.value)} onBlur={() => setTouched(true)} />
      {touched && !valid && <p role="alert">Enter a quantity from 1 to 100</p>}
      <button disabled={!valid}>Save</button>
    </form>
  );
}
```

## The story

In Microsoft's way of testing components, a small story shows the component in one situation. `src/QuantityForm.story.tsx`:

```tsx
import { useState } from 'react';
import { QuantityForm } from './QuantityForm';

// The story records what the form saves, so that the test can read it on the page.
export const Editing = () => {
  const [saved, setSaved] = useState('');
  return <>
    <QuantityForm onSave={quantity => setSaved(String(quantity))} />
    <form hidden><input data-testid="saved" readOnly value={saved} /></form>
  </>;
};
```

## The test

`tests/components/quantity-form.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

test('DRAFT_UI_03 explains an invalid quantity and saves the corrected one', async ({ mount }) => {
  const form = await mount('QuantityForm/Editing');
  const quantity = form.getByRole('spinbutton', { name: 'Quantity' });
  const save = form.getByRole('button', { name: 'Save' });
  const message = form.getByRole('alert');
  await expect(message).toBeHidden();
  await expect(save).toBeEnabled();

  await quantity.fill('0');
  await quantity.blur();
  await expect(message).toHaveText('Enter a quantity from 1 to 100');
  await expect(save).toBeDisabled();

  await quantity.fill('1');
  await expect(message).toBeHidden();
  await save.click();
  await expect(form.getByTestId('saved')).toHaveValue('1');
});
```

The test checks the state before, after the mistake and after the correction. Without the first check, a message that is always visible would pass.

## The setup

A project needs this once. The gallery is a page that shows one story at a time. Its two files, `playwright/gallery/index.html` and `playwright/gallery/main.tsx`, come from the worked example in `playwright-component-testing` → `references/gallery-spec.md` and were used as they are.

`playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  projects: [
    {
      name: 'components',
      testDir: './tests/components',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5173/playwright/gallery/index.html', serviceWorkers: 'block', reuseContext: true },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173/playwright/gallery/index.html',
    reuseExistingServer: !process.env.CI,
  },
});
```

5173 is Vite's usual port. Change it if your project uses another one.

## Run

```sh
npx playwright test --project=components
```

Expect `1 passed`.

## Check that the test works

Each of these faults made the test fail:

| Fault | What the test reports |
|---|---|
| 0 is allowed | The message doesn't appear |
| The message is always visible | `toBeHidden` fails at the first check |
| The message stays after the correction | The second `toBeHidden` fails |
| The Save button is never disabled | `toBeDisabled` fails |
| The form saves the first quantity | Expected: "1", received: "10" |

The test doesn't show what happens when the server refuses the save. Use `/qa-mock` for that.
