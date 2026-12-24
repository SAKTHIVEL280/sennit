// After home-edit.js and a restart.
await until("Spaces are ready", () => S.row);
const { home, spaces } = gSennit;
const kinds = home.saved.cards.map(c => c.kind);
is("Home comes back as it was", kinds, ["clock"]);
await until("the picture nobody uses is deleted", async () => (await IOUtils.getChildren(PathUtils.join(PathUtils.profileDir, "sennit"))).filter(p => PathUtils.filename(p).startsWith("home-")).length == 1);
is("and the one in use stays", document.querySelector("#sennit-home .wall")?.naturalWidth, 40);
