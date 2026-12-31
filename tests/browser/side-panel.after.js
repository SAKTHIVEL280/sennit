// After a restart the panel is where it was.
await until("the panel is back", () => document.getElementById("sennit-panel")?.querySelector("li")); is("with the same list, on the same side", [document.querySelector("#sennit-panel h2").textContent, document.documentElement.getAttribute("sennit-panel")], ["Notes", "left"]);
