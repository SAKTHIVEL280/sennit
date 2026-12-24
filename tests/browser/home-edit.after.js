// After home-edit.js and a restart.
await until("Spaces are ready", () => S.row);
const { home, spaces } = gSennit;
const kinds = home.saved.cards.map(c => c.kind);
is("Home comes back as it was", kinds, ["clock"]);
