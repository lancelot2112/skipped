# Skipped

A single-page web app for the money you didn't spend.

Tap what you talked yourself out of — a pop at the gas station, eating out
instead of in. It accrues into a **potential** bucket showing what that amount
is worth applied to your mortgage principal. At month end you say how much of
it you actually paid against the loan; the rest still counts as skipped, it
just doesn't earn the multiplier. The headline is the time it cuts off your
term.

## Design constraints

- **No accounts, no bank linkage, no network calls.** Everything lives in
  `localStorage` on the device. The page is served static and never phones home.
- **The tap must stay effortless.** Preset amounts instead of an entry field;
  configurable once in settings so they match the prices you actually hesitate over.
- **Honesty is free.** Answering "None" at month end still credits the tally, so
  there is no reason to misreport. The incentive to pay lives in the multiplier,
  not in withholding credit.

## Install

Open the site on your phone and add it to your home screen:

- **iPhone (Safari only):** Share → Add to Home Screen
- **Android (Chrome):** ⋮ → Install app

It ships a web-app manifest and embedded icons, so Android installs it as a
standalone app. Each device keeps its own independent ledger.

## The math

Extra principal buys back the interest that principal would have accrued, so the
value of a skipped dollar is `(1 + r)^k − 1` where `r` is the monthly rate and
`k` is months remaining. It depends only on the rate and the remaining term —
not on the balance — and it decays on its own as the term burns down.

Time saved is concave rather than linear, so two people's month-deltas should
not be summed as if exact.

## Files

`index.html` is the whole app — no build step, no dependencies.
