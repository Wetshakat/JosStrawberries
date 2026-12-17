# Plan: admin dashboard

Date: 16 December 2026.

This plan covers the admin app: the screens the Jos Strawberries and Grains team uses to run the platform. The requirements are A1 to A8 in the PRD. The endpoints are in the "Admin" section of the API contract. Research is in the research log, entry R-005.

## What is there today

- `/admin` has one page, `AdminHome`. It is inside `AreaLayout`, which has a plain header, the full name, and **Log out**.
- Before 16 December, `AdminHome` was a placeholder: 8 numbers from `GET /admin/overview`.
- Commit `a8260ce` (16 December, pushed to main without a PR) replaced it with three tabs built on the Express backend:
  - **Overview:** 10 stat cards.
  - **Users:** every user, with **Approve** for merchants and transporters and an on/off switch for each account.
  - **Logs:** the admin activity log.
- Since the same commit, mock mode does not work: log-in in the demo build returns 404. The admin screens cannot be demoed or built against mock data until this is fixed (see "Before we start").

### What the Express backend has, and what it lacks

| Need (PRD) | Contract endpoint | Express backend |
| --- | --- | --- |
| A1 Overview | `GET /admin/overview` | `GET /api/admin/dashboard`. Different numbers: no money, no devices, no alerts. |
| A2 Approve or reject owners | `POST /admin/owners/:id/approve`, `/reject` | `PATCH /api/admin/merchants/:id/approve`. No reject. |
| A2 Approve or reject units | `POST /admin/units/:id/approve`, `/reject` | None. Cold rooms go live without review. |
| A3 Devices | `GET`/`POST /admin/devices`, `/link`, `/unlink` | None |
| A4 Bookings, payments, payouts | `GET /admin/bookings`, `GET /admin/payouts` | None |
| A5 Alerts and device status | `GET /admin/alerts` | None |
| A6 Commission rate (P1) | `GET`/`PATCH /admin/settings` | None |
| A7 Suspend a user (P1) | `POST /admin/users/:id/suspend` | `PATCH /api/admin/users/:id/status` |
| A8 Release or refund by hand (P1) | `POST /admin/bookings/:id/release`, `/refund` | None |
| Not in the PRD | None | `GET /api/admin/activity-logs` |

So most admin screens can only run on mock data for now. This plan designs to the contract. Wetshakat decides how and when the backend catches up.

## Before we start

1. **Fix mock mode.** Without it, nothing in this plan can be shown. The fix routes calls to the mock handlers again when `VITE_USE_MOCKS` is on, and leaves the real backend path as it is.
2. **Agree with Wetshakat** on three questions. Each one changes the screens:
   - Do units need approval, or only owners? The PRD says both (A2). The backend approves owners only.
   - Do vehicles belong to owners (PRD, contract) or to a separate transporter role (backend)? This plan follows the PRD: one "Owners" list, and units of both kinds.
   - Which backend endpoints come first? This plan suggests the order in "Order of work".

## Who uses it, and where

The admins are a small internal team. They review owners at a desk and check alerts from a phone. So:

- **Laptop first, phone must work.** From 1024 px: a left sidebar with the sections. Below 1024 px: the header with the JSG wordmark and a **Menu** button that opens the same sheet as the website menu.
- Content width up to 1208 px, like the landing page. Tables become lists of cards below 768 px.
- Same tokens, type and components as the rest of the app. No dark sidebar: the sidebar is the page tone, and the active section gets the `bg-field` capsule, like the tab bar.

## Sections

| Section | Path | PRD | Priority |
| --- | --- | --- | --- |
| Overview | `/admin` | A1 | P0 |
| Approvals | `/admin/approvals` | A2 | P0 |
| Bookings | `/admin/bookings` | A4 | P0 |
| Money | `/admin/money` | A4, A8 | P0 (A8 is P1) |
| Devices | `/admin/devices` | A3, A5 | P0 |
| Alerts | `/admin/alerts` | A5 | P0 |
| Users | `/admin/users` | A7 | P1 |
| Settings | `/admin/settings` | A6 | P1 |

The admin's name and **Log out** sit at the bottom of the sidebar (in the menu sheet on a phone). Admins have no account page, as in the account plan. Approvals and Alerts show a count beside their name when something waits.

### Overview

Patterns seen in Klook and Shopify: the page opens with **what needs action**, then the totals.

1. **Needs you**: one row for each kind of open work, only when the count is above 0. Each row links to its section, already filtered:
   - "2 owners to review"
   - "1 unit to review"
   - "1 critical alert" (danger tone, first in the list)
   - "2 warnings"
   - "1 device offline"
   - P1: "1 booking in dispute"

   When nothing waits: "Nothing needs you right now." with a check icon.
2. **Totals**, in three groups:
   - **Units**: cold rooms, vehicles.
   - **People**: owners (approved), farmers.
   - **Bookings and money**: active bookings, completed this month, money held now, gross this month, commission this month.
3. No charts for the MVP. With a few weeks of data a chart says nothing, and DD-016 already rules out numbers we cannot back.

Data: `GET /admin/overview`. It refreshes when the page regains focus and when an `alert.created` or `device.status` event arrives.

### Approvals

Patterns seen in Discord and Whop: a list with **To review / Approved / Not approved** tabs, and the details open beside the list with the actions at the top.

- Two lists, **Owners** and **Units**, each with the three tabs. "To review" is the default tab. The oldest request comes first, so nobody waits longest.
- Each row: name, place, what they have (cold rooms, vehicles, both), the date they applied.
- Selecting a row opens the details. On a laptop they open in a right panel; on a phone, as a full page.
  - **Owner details**: business name, address on a map, phone, what they have. Payout account: bank name, account name and last 4 digits. List of their units with status.
  - **Unit details**: photos, type, location, capacity, price, produce. For a vehicle: plate number and service area. The owner's name links to the owner. The price preview from onboarding: "500 kg for 7 days costs a farmer ₦70,000."
- Actions:
  - **Approve**: one press, no dialog. It can be undone by suspending later (P1). Toast: "Plateau Cold Hub approved."
  - **Not approve**: opens a dialog. Title "Not approve this owner?". A required reason field. The help text says "The owner sees this reason." Buttons **Cancel** and **Not approve**. The reason goes to the owner by SMS and in the app.
- A unit cannot be approved while its owner is still in review. The button explains why instead of failing.

Words: the API value `REJECTED` reads **Not approved**, as in the unit statuses. "Rejected" is too harsh for an owner who only needs to fix an address.

### Bookings

Pattern seen in Square: one table with filters above it.

- Filters: status (the booking status words), type (cold room, vehicle), date range, and a search for a booking code or a phone number.
- Columns: code, farmer, unit and owner, dates, amount, status. On a phone each booking is a card with the same facts.
- A row opens the booking: the same timeline and details the owner sees (`OwnerBookingDetailsPage` parts), read-only, plus the payment and payout lines.
- P1, A8: a booking in dispute shows **Release to owner** and **Refund farmer**. Each opens a dialog that names the amount and the person ("Refund ₦63,000 to Musa Danjuma?"). The dialog says this cannot be undone. Money actions always confirm (DD-008).

Data: `GET /admin/bookings?status=&type=&from=&to=`.

### Money

- Three numbers at the top: money held now, paid to owners this month, commission this month.
- **Payouts** table: owner, booking code, amount, commission, status (**Waiting**, **Paid**, **Failed**), date. Filter by status. **Failed** payouts come first.
- A failed payout shows the reason from the payment provider and the owner's phone number, so the team can call them.

Data: `GET /admin/payouts?status=`. Payment status comes with each booking.

### Devices

- Table: serial number, the unit it is linked to, **Online** or **Offline**, the latest reading and when it arrived. Offline devices come first.
- **Register device**: a dialog with one field, the serial number. After saving, the dialog shows the broker credentials **once**, with a copy button and the text "Copy these now. You cannot see them again." The dialog closes only with **I saved them**.
- **Link to unit**: choose an approved unit from a list (search by unit or owner name). A unit can have one device.
- **Unlink**: a dialog, because readings stop showing for the owner and the farmer. "Unlink this device from Cold Room B? Readings stop showing until you link it again."

Data: `GET /admin/devices`, `POST /admin/devices`, `/link`, `/unlink`. Live status from `device.status` events.

### Alerts

- Tabs **Open** and **Closed**. Open alerts are sorted by severity first (critical, then warning), then newest first.
- Each alert: severity badge with an icon and a word (never color alone), unit and owner, what happened ("14.2 °C, safe range 10–13 °C for tomatoes", or "No data for 10 minutes"), and how long ago it started.
- The alert links to its unit, which shows the live reading.
- A new alert appears at the top of the list as it arrives, with a toast for critical alerts only.

Data: `GET /admin/alerts?open=true`, live from `alert.created` events.

### Users (P1)

- Tabs **Farmers** and **Owners**, with search by name or phone.
- **Suspend**: a dialog with a reason. A suspended owner's units stop showing to farmers. Active bookings continue.

### Settings (P1)

- Commission rate, as a percent, with a note: "Applies to bookings made after you save."
- The other values (payment hold time, owner reply time, auto-confirm delivery) are shown read-only.

## States every section needs

- **Loading**: skeleton rows the shape of the content, not a spinner in an empty page.
- **Empty**: what is missing and why. For example "No units to review. New units show here after an owner adds them."
- **Error**: "Could not load bookings. Check your connection and try again." with **Try again**.
- **Not allowed** (403): "Only the admin team can see this page." with a link to the home page.

## Components to add

- **Data table**: header, rows, sort on dates, row press opens the details, cards below 768 px. Built from a plain `<table>` with our tokens. No table library: our tables hold one page of 20 rows.
- **Sidebar nav**, with the count badge.
- **Detail panel** (laptop) that becomes a page (phone).
- **Stat** (label and number) and **Needs-you row**.

All go in the design system's component list when they land.

## Mock work

Mock handlers exist for `/admin/overview`, `/admin/units` and `/admin/bookings`. Add the rest of the admin section of the contract:

- owners and farmers
- approve and reject
- devices, link and unlink
- alerts
- payouts
- settings

Add sample data for each section: at least one owner and one unit in review, one offline device, one critical alert and one failed payout. Every screen then has something to show. Mock log-in needs an admin account; use the same pattern as Musa and Amina.

## Order of work

Each row is its own pull request.

| PR | Contents | Priority |
| --- | --- | --- |
| 0 | Fix mock mode | Must come first |
| E | Admin shell: sidebar, phone menu, routes, the empty states, all admin mock handlers and data. Overview. | P0 |
| F | Approvals: owners and units, details panel, approve, not approve | P0 |
| G | Bookings and Money | P0 |
| H | Devices and Alerts, with live events | P0 |
| I | Users, Settings, release and refund | P1 |

Design first: draw Overview and Approvals in Figma at 1440 px and 360 px, then build PR E and PR F. The other sections reuse the same table and panel, so they can go straight to code.

For the backend, the order that unblocks the most: owner and unit approval with reject, then bookings and payouts lists, then devices and alerts.

## Decisions

Recorded in `docs/design/decisions/design-decisions.md`. All wait for the designer's yes.

- **DD-033**: The admin Overview opens with a **Needs you** list, then totals. No charts in the MVP.
- **DD-034**: The admin app is **laptop first**: a left sidebar from 1024 px, the menu sheet below it. Tables become cards below 768 px.
- **DD-035**: **Approve** is one press. **Not approve** needs a reason in a dialog, and the owner sees that reason. `REJECTED` reads "Not approved".
- **DD-036**: Device broker credentials show **once**, in a dialog that closes only with **I saved them**.
