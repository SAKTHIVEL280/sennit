# ADR 6: Firefox keeps the bookmarks, Sennit adds to them

**Status.** In use since 24 December 2026. That day the owner required that Firefox’s bookmarks and Sennit’s never overlap, because two sets caused faults in an earlier browser. The way below meets that and was chosen by the agent. Changing it later risks losing bookmarks.

**Context.** The bookmarks bar arrives in M2. Bookmarks with a reason, collections and a next step arrive in M5. The earlier plan put every bookmark in Sennit’s own library. Firefox also has a bookmark store, used by its address bar, import, export and extensions. Two complete stores would drift apart.

**Options.**

| Option | For | Against |
| --- | --- | --- |
| Sennit’s library holds every bookmark | One transaction for a bookmark and its next step | The bar, address bar, import, export and extensions would each need replacing or syncing |
| Firefox holds the bookmark, the library holds what Sennit adds | Everything Firefox offers keeps working. Far less code. | A save touches two databases |

**Decision.** Firefox stores the address, title, folder and tags. The library stores the reason, collections, unread mark and next step, linked by Firefox’s bookmark ID.

**Consequences.**

- There is one set of bookmarks and one place to see it. The star, Ctrl+D, the bookmarks bar, the panel, the address bar and import all show and change the same records.
- Firefox’s own save window, library window and bookmarks sidebar are replaced by Sennit’s, not kept beside them. The full list is in [One of each](../engineering/architecture.md).
- Before saving, Sennit looks the address up in Firefox’s store. An address that is already there opens the existing bookmark.

- The library record also keeps its own copy of the address and title, and is saved first, in one transaction. If the browser stops before Firefox has its bookmark, the next start adds it. Nothing is reported as saved before the library has it.
- Extensions and imports can change or delete a bookmark without Sennit. The library must notice, keep the reason and ask what to do with it.
- Prove both cases with a forced stop at each step, as in [resilience](../resilience.md).
