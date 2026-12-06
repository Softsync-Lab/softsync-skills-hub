# Push cookbook

Ready-made push notifications you can turn on in a minute. Each recipe comes two ways:

- **A workflow file** in [`workflows/`](workflows). Install it with one command, or with your own code through the API, and change it like any other code. See [Install and manage the workflow files](#install-and-manage-the-workflow-files).
- **One sentence** to copy into **Autopilot**. Choose **Let's build**, check the draft, then **Save** and **Turn on**.

Both give the same workflow, and it shows in **Autopilot** either way.

Every push starts with **something that changes on a record**, or with **a time**. The record can be a deal or ticket linked to the person, or the person's own contact. Your team moving a deal to *Won* is a change. So is a form, an import or your own system updating the record through the API. You don't send anything by hand: change the record, and the push goes out.

Before you start, your app is connected and your customers' phones are registered (see [the push example](../README.md)). The recipes use the tables every workspace starts with: **Deals**, **Contacts** and **Support tickets**. Use your own table and field names if yours differ.

| | Recipe | Starts when | Your customer gets | File |
| --- | --- | --- | --- | --- |
| 1 | [Order confirmed](#1-order-confirmed) | A deal moves to *Won* | "Your order is confirmed." | [`01`](workflows/01-order-confirmed.json) |
| 2 | [Every step of the way](#2-every-step-of-the-way) | A deal's stage changes | "Your order is now at: negotiation" | [`02`](workflows/02-every-step-of-the-way.json) |
| 3 | [We're on it](#3-were-on-it) | A ticket moves to *In progress* | "We're looking at your request now." | [`03`](workflows/03-were-on-it.json) |
| 4 | [Request solved](#4-request-solved) | A ticket moves to *Completed* | "Your request is solved." | [`04`](workflows/04-request-solved.json) |
| 5 | [Welcome aboard](#5-welcome-aboard) | A contact's own status changes to *Active* | "Welcome! Your account is now active." | [`05`](workflows/05-welcome-aboard.json) |
| 6 | [Today's the day](#6-todays-the-day) | Every morning at 8 | "Your bike is ready to pick up today." | [`06`](workflows/06-todays-the-day.json) |
| 7 | [See you tomorrow](#7-see-you-tomorrow) | Every evening at 6 | "See you tomorrow!" | [`07`](workflows/07-see-you-tomorrow.json) |
| 8 | [Right on time](#8-right-on-time) | The date and time on the deal | "It's pickup time." | [`08`](workflows/08-right-on-time.json) |
| 9 | [A few days later](#9-a-few-days-later) | Two days after a deal is won | "How is your new bike?" | [`09`](workflows/09-a-few-days-later.json) |
| 10 | [Once a month](#10-once-a-month) | The 1st of every month at 9 | "Your monthly statement is ready." | [`10`](workflows/10-once-a-month.json) |
| 11 | [Every month, on their day](#11-every-month-on-their-day) | The date on each contact, then a month later, and so on | "Time for your monthly check-in." | [`11`](workflows/11-every-month-on-their-day.json) |

## When a record changes

### 1. Order confirmed

The customer hears the moment you say yes.

**Or tell Autopilot:**

```text
When a deal moves to Won, send a push to the deal's contact: "Your order is confirmed. We'll tell you when it's ready."
```

- **Workflow file:** [`workflows/01-order-confirmed.json`](workflows/01-order-confirmed.json)
- **What sets it off:** the deal's **Stage** changes to *Won*.
- **Try it:** open a test deal whose contact has the app, and move it to *Won*. The push is on the phone in seconds.

### 2. Every step of the way

The customer follows their order without calling you. The push names the new stage.

**Or tell Autopilot:**

```text
When a deal's stage changes, send a push to the deal's contact with the new stage: "Your order is now at: <the new stage>"
```

- **Workflow file:** [`workflows/02-every-step-of-the-way.json`](workflows/02-every-step-of-the-way.json)
- **What sets it off:** any change to the deal's **Stage**.
- **Try it:** move a test deal from *Proposal* to *Negotiation*. The push says "Your order is now at: negotiation" (the stage as it is stored on the deal).

### 3. We're on it

The customer knows a person picked up their request.

**Or tell Autopilot:**

```text
When a support ticket moves to In progress, send a push to the ticket's contact: "We're looking at your request now."
```

- **Workflow file:** [`workflows/03-were-on-it.json`](workflows/03-were-on-it.json)
- **What sets it off:** the ticket's **Status** changes to *In progress*.
- **Try it:** open a test ticket linked to a contact with the app, and set it to *In progress*.

### 4. Request solved

The customer hears it's fixed, without checking their email.

**Or tell Autopilot:**

```text
When a support ticket moves to Completed, send a push to the ticket's contact: "Your request is solved. Thanks for your patience!"
```

- **Workflow file:** [`workflows/04-request-solved.json`](workflows/04-request-solved.json)
- **What sets it off:** the ticket's **Status** changes to *Completed*.
- **Try it:** set a test ticket to *Completed*.

### 5. Welcome aboard

The push follows a change on the person themselves: their status, their plan, their membership.

**Or tell Autopilot:**

```text
When a contact's status changes to Active, send a push to that contact: "Welcome! Your account is now active."
```

- **Workflow file:** [`workflows/05-welcome-aboard.json`](workflows/05-welcome-aboard.json)
- **What sets it off:** the contact's own **Status** changes to *Active*, whether your team sets it, a form does, or your system updates it through the API.
- **Try it:** set a test contact who has the app to *Active*. The push is on their phone in seconds.

## At a time

Times are your own: "at 8" means 8 in the time zone on your profile. The draft shows the time zone it used, so you can check it before you turn it on.

A schedule reaches everyone, however many there are. It finds them 100 at a time and goes back for the next 100 until nobody is left. You see this as the **More than 100?** step in the draft.

### 6. Today's the day

Everyone who's due today hears it first thing, and nobody on your team has to remember.

**Or tell Autopilot:**

```text
Every morning at 8, send a push to the contact of each deal whose close date is today: "Your bike is ready to pick up today."
```

- **Workflow file:** [`workflows/06-todays-the-day.json`](workflows/06-todays-the-day.json)
- **What sets it off:** the clock. Each morning it finds the deals whose **Close date** is today and pushes each contact once.
- **Try it:** give a test deal tomorrow's close date, so it's due the next morning. At 8 the push arrives. (The Autopilot's **Test** button is a dry run: it shows the steps but sends nothing.)

### 7. See you tomorrow

A reminder the evening before, so fewer people forget to come.

**Or tell Autopilot:**

```text
Every evening at 6, send a push to the contact of each deal whose close date is tomorrow: "See you tomorrow! Your bike will be ready."
```

- **Workflow file:** [`workflows/07-see-you-tomorrow.json`](workflows/07-see-you-tomorrow.json)
- **What sets it off:** the clock. Each evening it finds the deals whose **Close date** is tomorrow.
- **Try it:** give a test deal the day after tomorrow as its close date. At 6 tomorrow evening the push arrives.

### 8. Right on time

The push goes at the exact time on the record: the pickup, the appointment, the start of the class. Never before.

**Or tell Autopilot:**

```text
When a deal's close date changes, wait until that date and time, then send a push to the deal's contact: "It's pickup time. Your bike is waiting at the front desk."
```

- **Workflow file:** [`workflows/08-right-on-time.json`](workflows/08-right-on-time.json)
- **What sets it off:** setting or moving the deal's **Close date**. If you move it again, the push follows the new time.
- **Try it:** set a test deal's close date to two minutes from now. The push arrives at that minute.

### 9. A few days later

A friendly check-in after the sale, while it still matters to them.

**Or tell Autopilot:**

```text
When a deal moves to Won, wait 2 days, then send a push to the deal's contact: "How is your new bike? Tell us in the app if anything isn't right."
```

- **Workflow file:** [`workflows/09-a-few-days-later.json`](workflows/09-a-few-days-later.json)
- **What sets it off:** the deal's **Stage** changes to *Won*. The push goes two days later.
- **Try it:** move a test deal to *Won*. Its **History** shows the run waiting until the push is due.

### 10. Once a month

The same message to everyone with your app, on the same day each month.

**Or tell Autopilot:**

```text
On the 1st of every month at 9, send a push to every contact with the app: "Your monthly statement is ready in the app."
```

- **Workflow file:** [`workflows/10-once-a-month.json`](workflows/10-once-a-month.json)
- **What sets it off:** the clock, on the 1st of each month. It pushes each contact who has your app once.
- **Try it:** the draft shows it runs on day 1 of the month at 9:00. Turn it on, and the next 1st the push arrives.

### 11. Every month, on their day

Each person gets their own monthly reminder, on the day that's right for them: a renewal, a service, a payment.

**Or tell Autopilot:**

```text
Every morning at 9, send a push to each contact whose next follow-up date is today: "Time for your monthly check-in. Open the app to book.", then move their next follow-up date one month later.
```

- **Workflow file:** [`workflows/11-every-month-on-their-day.json`](workflows/11-every-month-on-their-day.json)
- **What sets it off:** the date on each contact. When it comes, the push goes out and the date moves one month on, so next month it comes again. Change the date by hand to move someone's day.
- **Try it:** set a test contact's **Next follow-up date** to tomorrow. At 9 the next morning the push arrives, and the date now shows a month later.
- **Your own field:** use any date on the contact, like *Renewal date*. For every week or every year, say "one week later" or "one year later" instead. For a birthday, keep a *Next birthday* date and move it one year later.

## Install and manage the workflow files

Every recipe is a plain JSON file: what starts it (`trigger`) and what it does (`nodes`). Your own code can create, read, change and delete workflows the same way.

### With the script

[`workflows.mjs`](workflows.mjs) needs only Node 18+ and a workspace API key. It reads `SOFTSYNC_API_KEY` from `../server/.env`, the same key [the push example server](../server) uses.

```bash
node workflows.mjs check workflows/01-order-confirmed.json    # check it fits your workspace
node workflows.mjs create workflows/01-order-confirmed.json   # create: checked, saved and on
node workflows.mjs list                                       # read: every workflow, on or off
node workflows.mjs get order_confirmed_push                   # read: one workflow as JSON
node workflows.mjs update workflows/01-order-confirmed.json   # update: replaced, stays on
node workflows.mjs on order_confirmed_push                    # switch on (or: off)
node workflows.mjs delete order_confirmed_push                # delete: stops at once
```

Make it yours by changing the file: the text, the table in `tableApiNames`, the field and value in `transitions`, or the `cron` and `timezone` of a schedule. Then run `update`. It stays on (or off) as it was, and the next run uses the new version.

`create` and `update` check the file first, the same check Autopilot runs. A file with a mistake is refused and nothing is saved. The answer names each step and field that's wrong, for example a field your table doesn't have, or a `{{blank}}` in the text with nothing to fill it.

### With your own code

The script makes these calls. Send the API key in the `x-api-key` header.

| To | Call | Body |
| --- | --- | --- |
| Check first | `POST /workflow/steps/compile` | `{ "definition" }`. Save only when no diagnostic has `"severity": "error"` |
| Create (it's on at once) | `POST /workflow/workspace/create` | `{ "workflowName", "version", "displayName", "description", "definition" }`, where `definition` is the file |
| List | `GET /workflow/workspace` | |
| Read one | `GET /workflow/workspace/{workflowName}` | |
| Update (stays on or off) | `PUT /workflow/workspace/{workflowName}` | `{ "version", "definition" }` |
| Switch on or off | `PATCH /workflow/workspace/{workflowName}/versions/{version}/enabled` | `{ "enabled": true }` |
| Delete | `DELETE /workflow/workspace/{workflowName}/versions/{version}` | |

Only the person who made a workflow, or an admin, can change or delete it. With an API key, that's the person who made the key.

### From an AI assistant

Connected to SoftSync over MCP, an assistant such as Claude can do the same from a sentence: *"Install the order confirmed push from the cookbook"*. It checks the workflow, saves it **switched off**, and you turn it on in **Autopilot** after a look. It can also list, change and delete workflows. See the [workflow authoring skill](../../../skills/softsync-workflow-authoring/SKILL.md).

## Make it yours

- **Your own words and fields:** change the table, the field, the value and the text. For example, *"When an order's status changes to Shipped, send a push to the order's customer: …"*. Autopilot uses the names from your workspace.
- **Put the record's details in the text:** ask for them in the sentence, for example *"…with the order number"*. Each push then shows that record's own value, never a blank.
- **A title and a link:** in the draft, open the push step's **Channel options** and add `{"title": "Order update", "link": "yourapp://orders/123"}`. The title shows in bold, and a tap opens that screen in your app.
- **Several recipes at once:** each Autopilot runs on its own. If two start on the same change (like recipes 1 and 9), the customer gets both pushes, each at its own time.

## Check that it worked

Every push is on the contact's **Interactions** tab:

| Status | Means |
| --- | --- |
| **Sent** | Apple or Google accepted it |
| **Delivered** | It reached the phone |
| **Read** | The customer tapped it |

If nothing arrives, open the Autopilot's **History**. A run that says *no device with the app* means that contact hasn't allowed notifications in your app yet, or their **App user ID** doesn't match the one your app uses.

People who turned pushes off (the contact's *Push opted out* is set) are skipped by every recipe.

---

Every recipe here is tested both ways, built from its sentence and installed from its file, against the real app with a real phone. What you copy works.
