# Contact request delivery

The homepage's `#demo` form collects email, phone and request details. It requests a conversation, not a reserved calendar appointment. The browser posts to the same-origin `/api/demo` endpoint. Cloudflare Pages validates the request, then calls the private-token-protected Google Apps Script web app in `integrations/google-contact-sender.gs`.

## Homepage call widget

The “Book a call” button opens a request form with a preferred date and time in the visitor’s local time zone. It uses the same endpoint and recipient as the demo form. The preferred time, time zone and optional project notes appear in the email body. The studio confirms availability manually. There is no calendar reservation or automatic invitation. The button falls back to the demo section if the browser cannot open the dialog.

## Configuration

1. Save the sender source in the Google Apps Script project owned by the authorized Google sender account. Run `configureSender` and approve Google's send-mail permission. The function creates the `FORM_TOKEN` Script Property without printing it.
2. Deploy a version as a web app, executing as the owner, with access set to Anyone. The public health check reveals only whether the sender is configured. Sending requires the private token.
3. Set production Cloudflare Pages variable `CONTACT_GOOGLE_URL` to the deployed `https://script.google.com/macros/s/.../exec` URL. Set **secret** `CONTACT_GOOGLE_TOKEN` to the `FORM_TOKEN` Script Property. Never put this token in source, frontend assets, URLs, logs or GitHub.
4. Deploy the site after saving the bindings. The framework preview route reads the same names from its server environment; preview environments must be configured separately.

Deployments are versioned: editing Apps Script alone does not update the live sender. Update its deployment to a new version after future sender changes. Keep the same token when updating. Rotate it in both Google Script Properties and Cloudflare if compromised.

## Delivery and safety

The sender is locked to `joe@spotlightsociety.org`; callers cannot override the recipient or sender. The visitor's validated email becomes Reply-To. Emails are sent using the authorized owner's Google account, with the display name Spotlight Society website. The Google account must remain active and authorized.

The API checks origin, input lengths, a honeypot and per-instance IP throttling. The sender checks the private token and validates fields again. It serializes requests, suppresses repeated request IDs for 48 hours and caps sending at 50 per Los Angeles calendar day, subject to Google's remaining daily mail quota. In-memory IP throttling is best-effort, not a distributed abuse limit. Sent IDs and aggregate daily counts are stored in Script Properties; the application does not log or persist submission contents. Google processes the email.

The form shows success only after Google MailApp accepts the send. This does not prove inbox receipt. Timeouts can leave delivery uncertain, so the browser preserves the same request ID when retrying unchanged fields. There is no automatic resend. Failed requests retain their details and offer email-draft and copy-request alternatives. Missing sender configuration fails closed with `delivery_not_configured`.

## Verification

Run `node --test studio/tests/contact-delivery.test.mjs` and `npm run build:pages --prefix studio` from the repository root. Tests use mocks and send no real email. Any live test must use authorized test details; never use customer information. Confirm provider acceptance separately from Joe's inbox receipt.

On December 9, 2026, FormSubmit's native verification flow returned a provider server error, and its API also rate-limited tests. This integration replaces FormSubmit; it requires no Squarespace DNS changes or verified Resend domain.
