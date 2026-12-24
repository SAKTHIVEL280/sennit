// The copy from the save before is used, and the broken file is still there to look at.
const files = (await IOUtils.getChildren(PathUtils.join(PathUtils.profileDir, "sennit"))).map(f => PathUtils.filename(f));
is("Spaces of the save before", Spaces.all.map(s => s.name), ["Personal", "Thesis"]);
is("the broken file is kept", files.some(f => f.startsWith("spaces.json.corrupt")), true);
