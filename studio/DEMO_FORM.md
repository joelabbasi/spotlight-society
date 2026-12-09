# Demo request form

The homepage's `#demo` section collects request details, email, and phone. All three are required. The same-origin `/api/demo` endpoint validates fields and forwards only those fields to the fixed recipient `joe@spotlightsociety.org` through FormSubmit. It does not accept recipient overrides. The visitor's email becomes Reply-To.

The form requests a conversation; it does not reserve a calendar appointment. It shows success only after a successful provider response without an activation warning. Invalid requests, oversized bodies, cross-origin submissions, and honeypot entries are rejected before any provider call. There is basic, per-server-instance abuse throttling. Submitted contact details are not logged or stored by the application. FormSubmit has its own processing and retention policies.

## Activation confirmed by user; delivery test accepted

The user confirmed clicking the activation link. They then explicitly approved a test via FormSubmit to `joe@spotlightsociety.org` containing only “Spotlight demo form delivery test — no customer inquiry,” with no phone or customer details.

FormSubmit returned `success: "true"` and “The form was submitted successfully.” This verifies provider acceptance after activation. Joe still needs to confirm inbox receipt; inbox delivery and a full customer-form submission have not been independently verified. The production domain may require its own activation after launch.

An earlier test containing contact details was rejected by automatic approval review and was not sent. Do not send further test emails without authorization.

Do not tell users that a demo is booked or an email has arrived based only on a successful HTTP response. Never send real customer data as part of a development test.

Provider documentation: https://formsubmit.co/documentation and https://formsubmit.co/ajax-documentation

## Delivery recovery — December 9, 2026

The live validation endpoint responds correctly, but the explicitly approved provider delivery test timed out without confirming acceptance. Provider availability checks were intermittent. Do not treat this as a confirmed delivered message or claim forwarding is restored.

The form now retains details on failure, bounds the browser's send wait, and offers a prefilled email draft and a copy-request button at all times. Both alternatives include the entered request and fixed business destination. They do not silently retry or automatically send another email. Inbox delivery still needs a confirmed provider test or replacement email service.

## Standard browser submission — December 9, 2026

A user-approved test through the production `/api/demo` handler returned HTTP 502 with `delivery_timeout`, confirming failure of its upstream handoff. The primary form now posts directly to FormSubmit's standard HTML form endpoint. This uses the provider's built-in verification rather than the failing server-to-server AJAX route. Email, phone and request details remain required, and default reCAPTCHA remains enabled. The provider returns to the website's confirmation URL after processing. Email draft and copy-request alternatives remain available.

The legacy `/api/demo` endpoint is retained with safe diagnostic codes, but is no longer the homepage's submission target. No claim is made that the browser flow or inbox receipt has been verified until a visitor completes provider verification and Joe confirms receipt. A provider activation email may still require Joe's action.
