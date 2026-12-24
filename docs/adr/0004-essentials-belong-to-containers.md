# ADR 4: Essentials belong to containers

**Status.** Accepted by the owner on 24 December 2026.

The earlier draft made an Essential a profile-wide shortcut. The owner wants Zen’s behavior, where Essentials are real tabs grouped by container and shared by every Space using that container. This keeps each login with its own set of icons and avoids opening a work shortcut in a personal account.

**Consequences.**

- Changing Space can change the visible Essentials. The container’s name and icon must make the reason clear.
- A live Essential would otherwise stop Home from ever appearing. It counts as a tab outside the current Space, so the existing Home decision table stays unchanged.
- Live Essentials use memory while loaded. They load on first click after a restart.
