// Nothing is lost, and the next save writes both again.
await until("Spaces are ready", () => S.row); const path = PathUtils.join(PathUtils.profileDir, "sennit", "spaces.json"); is("the Spaces and the pin are there", [Spaces.all.map(s => s.name), Spaces.all.flatMap(s => s.pins).length], [["Personal", "Thesis"], 1]);
S.create({ name: "Later", icon: "school", color: "leaf", container: 0 }); await until("it is saved again", async () => (await IOUtils.exists(path)) && (await IOUtils.readJSON(path)).spaces.length == 3);
