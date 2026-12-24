// After damage.js: the copy from the save before is used, and the broken file is still there to look at.
for (let i = 0; i < 40 && !gSennit.spaces.row; i++) await wait(100);
const names = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs").Spaces.all.map(s => s.name).join();
const files = (await IOUtils.getChildren(PathUtils.join(PathUtils.profileDir, "sennit"))).map(f => PathUtils.filename(f)).sort();
return names == "Personal,Thesis" && files.some(f => f.startsWith("spaces.json.corrupt")) ? "PASS" : [names, files];
