// The very first save has no save before it. damage-first.after.js runs after the restart.
const path = PathUtils.join(PathUtils.profileDir, "sennit", "spaces.json");
is("nothing was saved yet", await IOUtils.exists(path), false);
S.create({ name: "Thesis", icon: "school", color: "violet", container: 0 });
await until("the first save", () => IOUtils.exists(path));
await IOUtils.writeUTF8(path, '{"spaces":[{"na');
