# Push cookbook

Ready-made push notifications you can turn on in a minute. Each recipe is one sentence: copy it into **Autopilot**, choose **Let's build**, check the draft, then **Save** and **Turn on**.

Every push starts with **something that changes on a record**, or with **a time**. Your team moving a deal to *Won* is a change. So is a form, an import or your own system updating the record through the API. You don't send anything by hand: change the record, and the push goes out.

Before you start, your app is connected and your customers' phones are registered (see [the push example](../README.md)). The recipes use the tables every workspace starts with: **Deals**, **Contacts** and **Support tickets**. Use your own table and field names if yours differ.

| | Recipe | Starts when | Your customer gets |
| --- | --- | --- | --- |
| 1 | [Order confirmed](#1-order-confirmed) | A deal moves to *Won* | "Your order is confirmed." |
| 2 | [Every step of the way](#2-every-step-of-the-way) | A deal's stage changes | "Your order is now at: negotiation" |
| 3 | [We're on it](#3-were-on-it) | A ticket moves to *In progress* | "We're looking at your request now." |
| 4 | [Request solved](#4-request-solved) | A ticket moves to *Completed* | "Your request is solved." |
| 5 | [Today's the day](#5-todays-the-day) | Every morning at 8 | "Your bike is ready to pick up today." |
| 6 | [See you tomorrow](#6-see-you-tomorrow) | Every evening at 6 | "See you tomorrow!" |
| 7 | [Right on time](#7-right-on-time) | The date and time on the deal | "It's pickup time." |
| 8 | [A few days later](#8-a-few-days-later) | Two days after a deal is won | "How is your new bike?" |

## When a record changes

### 1. Order confirmed

The customer hears the moment you say yes.

**Tell Autopilot:**

```text
When a deal moves to Won, send a push to the deal's contact: "Your order is confirmed. We'll tell you when it's ready."
```

- **What sets it off:** the deal's **Stage** changes to *Won*.
- **Try it:** open a test deal whose contact has the app, and move it to *Won*. The push is on the phone in seconds.

### 2. Every step of the way

The customer follows their order without calling you. The push names the new stage.

**Tell Autopilot:**

```text
When a deal's stage changes, send a push to the deal's contact with the new stage: "Your order is now at: <the new stage>"
```

- **What sets it off:** any change to the deal's **Stage**.
- **Try it:** move a test deal from *Proposal* to *Negotiation*. The push says "Your order is now at: negotiation" (the stage as it is stored on the deal).

### 3. We're on it

The customer knows a person picked up their request.

**Tell Autopilot:**

```text
When a support ticket moves to In progress, send a push to the ticket's contact: "We're looking at your request now."
```

- **What sets it off:** the ticket's **Status** changes to *In progress*.
- **Try it:** open a test ticket linked to a contact with the app, and set it to *In progress*.

### 4. Request solved

The customer hears it's fixed, without checking their email.

**Tell Autopilot:**

```text
When a support ticket moves to Completed, send a push to the ticket's contact: "Your request is solved. Thanks for your patience!"
```

- **What sets it off:** the ticket's **Status** changes to *Completed*.
- **Try it:** set a test ticket to *Completed*.

## At a time

Times are your own: "at 8" means 8 in the time zone on your profile. The draft shows the time zone it used, so you can check it before you turn it on.

### 5. Today's the day

Everyone who's due today hears it first thing, and nobody on your team has to remember.

**Tell Autopilot:**

```text
Every morning at 8, send a push to the contact of each deal whose close date is today: "Your bike is ready to pick up today."
```

- **What sets it off:** the clock. Each morning it finds the deals whose **Close date** is today and pushes each contact once.
- **Try it:** give a test deal tomorrow's close date, so it's due the next morning. At 8 the push arrives. (The Autopilot's **Test** button is a dry run: it shows the steps but sends nothing.)

### 6. See you tomorrow

A reminder the evening before, so fewer people forget to come.

**Tell Autopilot:**

```text
Every evening at 6, send a push to the contact of each deal whose close date is tomorrow: "See you tomorrow! Your bike will be ready."
```

- **What sets it off:** the clock. Each evening it finds the deals whose **Close date** is tomorrow.
- **Try it:** give a test deal the day after tomorrow as its close date. At 6 tomorrow evening the push arrives.

### 7. Right on time

The push goes at the exact time on the record: the pickup, the appointment, the start of the class. Never before.

**Tell Autopilot:**

```text
When a deal's close date changes, wait until that date and time, then send a push to the deal's contact: "It's pickup time. Your bike is waiting at the front desk."
```

- **What sets it off:** setting or moving the deal's **Close date**. If you move it again, the push follows the new time.
- **Try it:** set a test deal's close date to two minutes from now. The push arrives at that minute.

### 8. A few days later

A friendly check-in after the sale, while it still matters to them.

**Tell Autopilot:**

```text
When a deal moves to Won, wait 2 days, then send a push to the deal's contact: "How is your new bike? Tell us in the app if anything isn't right."
```

- **What sets it off:** the deal's **Stage** changes to *Won*. The push goes two days later.
- **Try it:** move a test deal to *Won*. Its **History** shows the run waiting until the push is due.

## Make it yours

- **Your own words and fields:** change the table, the field, the value and the text. For example, *"When an order's status changes to Shipped, send a push to the order's customer: …"*. Autopilot uses the names from your workspace.
- **Put the record's details in the text:** ask for them in the sentence, for example *"…with the order number"*. Each push then shows that record's own value, never a blank.
- **A title and a link:** in the draft, open the push step's **Channel options** and add `{"title": "Order update", "link": "yourapp://orders/123"}`. The title shows in bold, and a tap opens that screen in your app.
- **Several recipes at once:** each Autopilot runs on its own. If two start on the same change (like recipes 1 and 8), the customer gets both pushes, each at its own time.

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

Every recipe here is built from its sentence and run against the real app with a real phone on each change, so what you copy works.
