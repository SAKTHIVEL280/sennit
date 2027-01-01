# ADR 5: Compact mode may hide the address

**Status.** Hiding both bars was decided by the owner on 24 December 2026. The conditions below are proposed.

The design rules used to say that the site address and window buttons always stay visible. The owner wants the tabs and the top bar to hide and come back on hover, as in Zen. A hidden address makes it easier for a page to imitate the browser, so hiding it needs conditions.

**Conditions.**

- Only the person can turn it on, in Sennit’s own interface. Websites, themes and imported layouts cannot.
- The real address shows for 1.6 seconds whenever the tab or the site changes. While the pointer is on the tabs where the bar would cover them, it shows as soon as the pointer has left that place.
- A permission prompt, certificate warning or pending download opens the bar and holds it open until it is answered.
- Recording indicators stay visible while the bars are hidden.
- The bar always opens over the page, at the top edge, by pointer, keyboard or touch.
- When the address is in the tab column, the column takes the place of the bar in every condition above and opens at its side edge.

**Added on 26 December 2026 by the owner.** With everything in the tab column only the window buttons were left on top. They hide from the start and wait behind a sign in the corner of the frame, three dots at first and a curved line since later that day. The address, its warnings and prompts are not part of this and stay in the column. A note tells of it the first time, **Always visible** brings them back for good, and the spacing for touch always shows them.

**Consequences.**

- A page could draw a fake bar at the top. The real one slides over it when the pointer reaches the edge. Test with people whether they notice, in M2.
- A page could also draw a false [floating address bar](../layouts.md). The real one shades the tabs too, which no page can do. With the tabs hidden or in full screen this sign is missing, so test that case in M2. Since 1 January 2027 the shade is light, by decision of the owner, so the sign is weaker than before.
- If the conditions cannot be met with Firefox’s own prompts, the bar or column with the address stays visible and only the other one hides.
