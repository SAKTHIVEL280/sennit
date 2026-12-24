# ADR 6: Firefox keeps the bookmarks, Sennit adds to them

**Status.** Proposed. Settle it before the bookmarks bar (LAY-11) is built in M2, because moving bookmarks later risks losing some.

**Context.** The bookmarks bar arrives in M2. Bookmarks with a reason, collections and a next step arrive in M5. The earlier plan put every bookmark in Sennit’s own library. Firefox also has a bookmark store, used by its address bar, import, export and extensions. Two complete stores would drift apart.

**Options.**

| Option | For | Against |
| --- | --- | --- |
| Sennit’s library holds every bookmark | One transaction for a bookmark and its next step | The bar, address bar, import, export and extensions would each need replacing or syncing |
| Firefox holds the bookmark, the library holds what Sennit adds | Everything Firefox offers keeps working. Far less code. | A save touches two databases |

**Decision.** Firefox stores the address, title, folder and tags. The library stores the reason, collections, unread mark and next step, linked by Firefox’s bookmark ID.

**Consequences.**

- The library record also keeps its own copy of the address and title, and is saved first, in one transaction. If the browser stops before Firefox has its bookmark, the next start adds it. Nothing is reported as saved before the library has it.
- Extensions and imports can change or delete a bookmark without Sennit. The library must notice, keep the reason and ask what to do with it.
- Prove both cases with a forced stop at each step, as in [resilience](../resilience.md).
