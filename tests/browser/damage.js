// Leaves a broken file of Spaces behind. damage.after.js runs after the restart.
const path = PathUtils.join(PathUtils.profileDir, "sennit", "spaces.json");
const saved = async names => (await IOUtils.exists(path)) && (await IOUtils.readJSON(path)).spaces.map(s => s.name).join() == names;
S.create({ name: "Thesis", icon: "school", color: "violet", container: 0 });
await until("the first save", () => saved("Personal,Thesis"));
S.create({ name: "Invoices", icon: "receipt", color: "ochre", container: 0 });
await until("the second save", () => saved("Personal,Thesis,Invoices"));
await IOUtils.writeUTF8(path, '{"spaces":[{"na');
