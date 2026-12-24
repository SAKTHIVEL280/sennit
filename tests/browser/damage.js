// Leaves a broken file of Spaces behind. damage-restart.js runs after the restart.
for (let i = 0; i < 40 && !gSennit.spaces.row; i++) await wait(100);
const S = gSennit.spaces, path = PathUtils.join(PathUtils.profileDir, "sennit", "spaces.json");
S.create({ name: "Thesis", icon: "school", color: "violet", container: 0 }); await wait(2500);
S.create({ name: "Invoices", icon: "receipt", color: "ochre", container: 0 }); await wait(2500);
const saved = JSON.parse(await IOUtils.readUTF8(path)).spaces.map(s => s.name);
await IOUtils.writeUTF8(path, '{"spaces":[{"na');
return saved.join() == "Personal,Thesis,Invoices" ? "ready" : saved;
