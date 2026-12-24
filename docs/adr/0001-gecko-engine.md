# ADR 1: Build on Gecko through Firefox ESR

**Status.** Gecko accepted by the owner on 24 December 2026. The ESR release line is the engineering choice.

**Context.** Sennit needs full uBlock Origin, container logins and deep control of the interface. The review compared a WebView2 shell, Chromium and Firefox.

**Decision.** Build a fresh codebase on Firefox’s source. Follow the Extended Support Release line, which receives security fixes without monthly interface changes.

**Consequences.**

- Full uBlock Origin and containers come from the platform. M0 still has to prove both in our build.
- We must ship every ESR security release and move to the next ESR before the old one ends.
- Mozilla’s names and logos cannot be used. Modified Firefox files stay under the MPL.
- Some sites test only in Chromium, so compatibility needs its own test pass in M9.
