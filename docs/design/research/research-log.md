# Research log

Mobbin research for the Jos Strawberries and Grains web app. Each entry records the question, the searches, what we saw, and the decision it informed. References link to Mobbin.

## R-001: Farmer search, results and unit details

Date: 14 December 2026. Platform: iOS (mobile-first patterns for a responsive web app).

**Question.** How do booking apps let people search by place, dates and amount, compare results, and see the full price before they book?

**Searches.**

- Screens: "parking or storage booking app search results list showing distance, availability and total price"
- Screens: "booking app search form with location, date range and quantity fields"
- Screens: "rental listing detail screen with photos, location map, price breakdown and reserve button"

**What we saw.**

1. **The search sits in one summary bar above the results.** Place, dates and amount collapse into one tappable bar; tapping it edits the search. Seen in [Marriott Bonvoy](https://mobbin.com/screens/3208f58a-efd1-4213-b4a7-cc65261f276e), [IHG](https://mobbin.com/screens/dc4c11e2-746a-45ab-bf5d-db4b8d3aee5a), [Turo](https://mobbin.com/screens/12e496b7-3684-4fe9-b9ed-ceb3b385a754), [Skyscanner](https://mobbin.com/screens/2881151f-90c2-4820-85a7-0512ec3b03a7).
2. **Filters are a row of chips under the bar.** [Turo](https://mobbin.com/screens/12e496b7-3684-4fe9-b9ed-ceb3b385a754), [Google Maps](https://mobbin.com/screens/2a81f624-0abe-44e9-92ac-146324d4601b), [Skyscanner](https://mobbin.com/screens/2881151f-90c2-4820-85a7-0512ec3b03a7), [IHG](https://mobbin.com/screens/dc4c11e2-746a-45ab-bf5d-db4b8d3aee5a).
3. **Result cards lead with the name, then distance, then price.** The best ones show the total for the whole stay as well as the rate: [Navan](https://mobbin.com/screens/0af01228-50ed-4b50-97bd-b3d37a1382b7) ("$203 total incl. tax & fees"), [Turo](https://mobbin.com/screens/12e496b7-3684-4fe9-b9ed-ceb3b385a754) ("$112 excl. taxes & fees"), [Marriott](https://mobbin.com/screens/3208f58a-efd1-4213-b4a7-cc65261f276e) ("Taxes and fees included").
4. **Search forms stack labelled rows with one big button at the bottom.** [IHG](https://mobbin.com/screens/4330e40b-b634-4b1f-9568-bce24c7f20a8) labels each row (Destination, Dates, Rooms & Guests). [World of Hyatt](https://mobbin.com/screens/7ff2b4c9-3e0d-4870-a196-2d8cf7bba9f3) uses steppers for amounts. [Trainline](https://mobbin.com/screens/985b63a8-a4a0-46a1-8d67-b5ed87fb1a5c) groups Where and When into cards.
5. **Detail pages pin the price and the main action to the bottom.** [Airbnb](https://mobbin.com/screens/b7e64cd3-2019-4efd-b6bb-b4b21165b8e3), [Vrbo](https://mobbin.com/screens/b634b73a-4c79-4cfd-a35c-ef31393bd52d), [Booking.com](https://mobbin.com/screens/a9bc7b70-344d-485c-8e5f-d33aa27d2972), [Turo](https://mobbin.com/screens/51acf45f-c426-46b4-8b51-f23ec32bf2f1). Vrbo adds "You will not be charged yet" under the button, and a "Price details" link that opens the breakdown.
6. **Key facts sit in a small grid of icon + label tiles.** [Vrbo](https://mobbin.com/screens/b634b73a-4c79-4cfd-a35c-ef31393bd52d) (bedrooms, sleeps, size), [Booking.com](https://mobbin.com/screens/a9bc7b70-344d-485c-8e5f-d33aa27d2972) (car details).

**Outliers.** [Agoda](https://mobbin.com/screens/4cbce2ae-5386-4c8a-b552-21bfb3510087) packs many coloured promo labels into one card. It is busy and hard to scan on a small screen. We avoid it.

**Decisions informed.** DD-013 (total price on every result card) and DD-008 (bottom sheets for price details and filters). For the unit details screen (next step): pin the price and the main action to the bottom, with a "Price details" link.

## R-002: Owner onboarding

Date: 14 December 2026. Platform: iOS.

**Question.** How do business apps sign up a merchant with a phone number, a code, a business type and business details?

**Searches.**

- Flows: "business or merchant onboarding with phone number sign up, verification code, business details and bank account setup"

**What we saw.**

1. **The business type is chosen from large cards with a title and one line of help.** [PayPal, Create a business account](https://mobbin.com/flows/fa29ae90-59f0-4491-8640-26ac950eaf2f) (Company, Nonprofit), [Airwallex onboarding](https://mobbin.com/flows/cc07156a-a771-4a38-ba3a-bc7b5627495e) (area of interest).
2. **A thin progress bar or step marks at the top show how far along the user is.** [Airwallex](https://mobbin.com/flows/cc07156a-a771-4a38-ba3a-bc7b5627495e), [alias onboarding](https://mobbin.com/flows/475edc15-1ee4-4664-a399-80e2cb97348d).
3. **The code screen repeats the phone number and offers "send another code".** [alias](https://mobbin.com/flows/475edc15-1ee4-4664-a399-80e2cb97348d).
4. **Each step asks for a small group of fields, with one button at the bottom.** [PayPal](https://mobbin.com/flows/fa29ae90-59f0-4491-8640-26ac950eaf2f), [Airwallex](https://mobbin.com/flows/cc07156a-a771-4a38-ba3a-bc7b5627495e).
5. **After sign-up, a calm "finish your profile" screen gives one next action.** [Airwallex](https://mobbin.com/flows/cc07156a-a771-4a38-ba3a-bc7b5627495e) ("Activate account").

**Decisions informed.** The choice card, progress bar and code-entry (OTP) components in the design system. For the onboarding screens (next step): choice cards for "What do you have?", four steps with a progress bar, and "Send another code" on the code screen.

## R-003: Landing page

Date: 15 December 2026. Platform: web (sections), plus a Pinterest moodboard.

**Question.** How do marketplaces open their landing page, and how do they explain "how it works" to two kinds of users?

**Moodboard.** 19 Pinterest pins saved with Zaboard to the board "Jos Strawberries & Greens", then imported to the Figma file's Moodboard page. Groups: farm marketplace and agritech landing pages, "how it works" sections, cold storage and logistics sites, African farmer photography, mobile landing pages. What they share: deep greens, real farmers in daylight, photos in rounded frames, rows of stats, numbered steps. Many put heavy text on dark full-bleed photos, which is hard to read on a small screen. We kept the photos in their own frames instead. The pins are mood only. Their photos belong to other people.

**Searches (Mobbin sections, web).**

- "two-sided marketplace hero section with search bar"
- "how it works section with numbered steps"

**What we saw.**

1. **The search sits in the hero, so the first action is the main job.** [Klarna](https://mobbin.com/sites/sections/81368750-7daf-4615-8a68-2006b9361221), [Webflow](https://mobbin.com/sites/sections/bef587eb-ca71-48ea-b83a-d8faa5832041) (with common searches under it), [Zendesk](https://mobbin.com/sites/sections/d22b2a8b-a8cb-40b2-9c03-65dc00cffd41), [Fiverr](https://mobbin.com/sites/sections/5ac201d4-8d2b-4e02-92a5-a660611dd378).
2. **Zendesk points each audience to its own route from the hero.** [Zendesk](https://mobbin.com/sites/sections/d22b2a8b-a8cb-40b2-9c03-65dc00cffd41) lists Apps, Themes and Partners as separate links beside the search.
3. **Steps read best as a short numbered list: a title and one line each.** [Railway](https://mobbin.com/sites/sections/35a42526-d3b6-4e26-abf7-47667d6e7479) (vertical, with a line joining the numbers), [Beside](https://mobbin.com/sites/sections/2cfd3169-f61f-4ca5-bd2a-67627febbc84) (01, 02, 03 in columns), [ClassPass](https://mobbin.com/sites/sections/193363c3-3373-49a5-a1d0-00ff01f07b4d).
4. **A calm photo next to plain copy carries trust without extra words.** [Faire](https://mobbin.com/sites/sections/a9159482-74fe-4b66-8b7d-54e23ad28912).

**Decisions informed.** DD-014 (search card in the hero), DD-015 (steps for farmers and owners), DD-016 (no invented numbers).

## R-004: Account page, log-out and phone menu

Date: 15 December 2026. Platforms: iOS (account screens), web (menus).

**Question.** Where do apps put log-out and personal details, and how do websites show their menu on a small screen?

**Searches.**

- iOS screens: "marketplace app account tab with profile details and log out button"
- Web screens: "mobile website header menu opened as full screen navigation sheet"

**What we saw.**

1. **The account tab starts with the person's name, then rows in groups.** [Fresha](https://mobbin.com/screens/9f5de068-8e35-4144-8bfb-abf636a1ff75), [Klook](https://mobbin.com/screens/21969b8e-dc11-4ec3-9a2b-46ad066d82b0), [Patreon](https://mobbin.com/screens/4d107c83-a8a8-4841-ba13-5b862c6c4d03).
2. **Log out comes last, in its own group, away from everyday rows.** [Fresha](https://mobbin.com/screens/9f5de068-8e35-4144-8bfb-abf636a1ff75), [Agoda](https://mobbin.com/screens/8c556389-4e1a-4ce7-9007-ebfcdae44f29), [Airalo](https://mobbin.com/screens/9b19534a-4a1f-42da-86d2-d272fa12b2db).
3. **Most apps log out at once. Turo asks to confirm first.** [Turo](https://mobbin.com/screens/c62b9974-58da-489a-978a-df59d166201e).
4. **When nobody is logged in, the account tab offers log-in at the top and keeps the other rows.** [Tock](https://mobbin.com/screens/e7e64a46-b0bc-4b62-a153-da065cf25b71).
5. **A small-screen menu is a full-height panel with a few large links.** [Open](https://mobbin.com/screens/a1869a59-77fb-4ff5-8149-527f1fb06747) (full screen, large links, account last), [Quartz](https://mobbin.com/screens/a1e94364-471c-4e96-8af6-5c8a9dc84446) (a panel from the side over a dimmed page). Most other web results were desktop menus and did not apply.

**Decisions informed.** Plan `docs/design/plans/account-menu-motion.md`: DD-027 (confirm log-out), DD-029 (owner account entry).

## R-005: Admin dashboard

Date: 16 December 2026. Platform: web.

**Question.** What does an admin or seller dashboard show first, and how do teams review and approve applications?

**Searches.**

- Web screens: "marketplace admin dashboard overview with key totals and a list of items waiting for review"
- Web screens: "admin review page to approve or reject a seller application with details and reject reason"

**What we saw.**

1. **The home page opens with work that waits, then the numbers.** [Klook](https://mobbin.com/screens/e9648862-c88a-49fd-8a4a-9ee36f3e89fd) (a to-do list and "Pending items" above the data), [Shopify](https://mobbin.com/screens/a14400bb-6617-4890-af09-01c012c69998) ("Fulfill orders 4", "Capture payments 1").
2. **Review queues use status tabs, and details open beside the list with the actions on top.** [Discord](https://mobbin.com/screens/77e2e431-ec73-4eaf-b60b-28b51482d09c) (Pending, All, Rejected; Approve and Reject in a side panel), [Assembly](https://mobbin.com/screens/f77c7f8c-610d-4a08-8264-9ea2aaaf5f3f) (an approvals inbox).
3. **Approve and deny sit side by side, and a toast confirms the result.** [Whop](https://mobbin.com/screens/88f31e08-8b43-4cf7-b26f-6d73d6a73dc1), [Klaviyo](https://mobbin.com/screens/8dd26845-c730-4da6-b953-570e5025ed49) (status filter and "Review rejected" toast).
4. **Long lists are tables with search and status filters above them, and a left sidebar for sections.** [Square](https://mobbin.com/screens/36ae5076-f9b4-488d-a3b9-ace1d89c8aba), [Klook](https://mobbin.com/screens/e9648862-c88a-49fd-8a4a-9ee36f3e89fd).

**Decisions informed.** Plan `docs/design/plans/admin-dashboard.md`: DD-033 (Needs you first), DD-035 (approve and not approve).
