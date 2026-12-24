# ADR 2: Ship the full feature list in the first beta

**Status.** Accepted by the owner on 24 December 2026.

**Context.** Engineering suggested a smaller first release because the scope is large and outside feedback would arrive sooner. The owner wants the first beta to contain the whole product, tested one part at a time.

**Decision.** The first beta contains every feature in the [beta scope](../beta.md). Work proceeds through milestones M0 to M10. The owner tests and accepts each milestone.

**Consequences.**

- Features cannot be quietly dropped to save time. Removing one is an owner decision recorded in the beta scope.
- People outside the project see Sennit later, so a wrong assumption costs more. See R-02 in the [risk register](../engineering/risks.md).
- Every milestone must leave a working browser.
