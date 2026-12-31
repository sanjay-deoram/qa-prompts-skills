# Saving a draft Test Plan

## Application Overview

People change the quantity of a draft and save it. Two people can have the same draft open. If someone else has saved in the meantime, the save is refused, and nobody's work may be lost.

## Test Scenarios

### 1. Saving a draft

**Seed:** `tests/seed.spec.ts`

#### 1.1. keeps-typed-quantity-when-save-is-refused

**Case ID:** DRAFT_E2E_01

**File:** `tests/saving/keeps-typed-quantity-when-save-is-refused.spec.ts`

**Steps:**
  1. Someone else saves a quantity of 11
  2. Type 12 and select Save
    - expect: the message "Someone else changed this draft" appears
    - expect: the field still shows 12
  3. Read the stored draft
    - expect: it still has the other person's quantity of 11

#### 1.2. says-when-draft-was-not-saved

**Case ID:** DRAFT_E2E_02

**File:** `tests/saving/says-when-draft-was-not-saved.spec.ts`

**Steps:**
  1. The service is down, or the connection is lost
  2. Type 12 and select Save
    - expect: the message "Not saved. Try again." appears
    - expect: the field still shows 12

#### 1.3. saves-with-keyboard-only

**Case ID:** DRAFT_E2E_03

**File:** `tests/saving/saves-with-keyboard-only.spec.ts`

**Steps:**
  1. Press Tab to reach the quantity and type 12
    - expect: the quantity field has the focus
  2. Press Tab, then Enter
    - expect: the message "Saved" appears
  3. Reload the page
    - expect: the field shows 12
