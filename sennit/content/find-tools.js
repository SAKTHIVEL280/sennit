/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Find tools for me (CUS-08): a person says what they do, and sees which parts of Sennit fit. Which ones is decided in
   Tools.sys.mjs. The answers live only as long as this sheet, and only the button at its end changes something. */

"use strict";

{
  const { Tools } = ChromeUtils.importESModule("resource:///modules/sennit/Tools.sys.mjs");
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { h, button, row, icon, spaces, home } = gSennit;
  const { redraw } = gSennit.controls;

  /** Tools with a command of their own can be tried at once. */
  const TRY = {
    next: () => gSennit.pickUp.toggle(),
    focus: () => gSennit.focus.toggle(),
    space: () => spaces.openForm(),
    reading: () => gSennit.panel.toggle("reading"),
    notes: () => gSennit.panel.toggle("notes"),
    collections: () => gSennit.bookmarks.toggleShelf(),
  };
  const PLACES = {
    home: { add: "Add to Home", words: "on Home", already: "It is on your Home" },
    bar: { add: "Add to the bar", words: "in the bar", already: "It is in the bar" },
  };

  const list = names => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

  const isThere = ({ home: kind, bar }) => ({
    home: !!kind && home.saved.cards.some(card => card.kind == kind),
    bar: !!bar && CustomizableUI.getPlacementOfWidget(bar)?.area == CustomizableUI.AREA_NAVBAR,
  });

  /** @returns {Function} the way back */
  const place = where => {
    const ways = [];
    const of = name => Tools.TOOLS.filter(tool => where.get(tool.id) == name);
    const cards = of("home");
    if (cards.length) {
      ways.push(home.change(saved => saved.cards.push(...cards.map(({ home: kind }) => HomeRules.makeCard(kind)))));
    }
    for (const { bar } of of("bar")) {
      const before = CustomizableUI.getPlacementOfWidget(bar);
      CustomizableUI.addWidgetToArea(bar, CustomizableUI.AREA_NAVBAR);
      ways.push(() => (before ? CustomizableUI.addWidgetToArea(bar, before.area, before.position) : CustomizableUI.removeWidgetFromArea(bar)));
    }
    return () => ways.reverse().forEach(back => back());
  };

  gSennit.tools = {
    open() {
      const answers = { goals: [], roles: [], interests: [] };
      const where = new Map(); // tool: "home" or "bar"
      const refused = new Set();
      let all = false;
      let sheet;

      const again = change => () => {
        change();
        redraw(sheet, () => sheet.replaceChildren(...draw()));
      };
      const line = ({ tool, why }) => {
        const { id, name, about, how } = tool;
        const there = isThere(tool);
        const places = Object.entries(PLACES).filter(([place]) => tool[place]);
        const put = place => again(() => (where.get(id) == place ? where.delete(id) : where.set(id, place)));
        const one = row(
          tool.icon,
          name,
          about,
          TRY[id] && button("Try it", () => (spaces.closeForm(), TRY[id]()), { "data-key": `try-${id}`, "aria-label": `Try ${name}` }),
          ...places
            .filter(([place]) => !there[place])
            .map(([place, { add }]) => button(add, put(place), { "data-key": `where-${id}-${place}`, "aria-label": `${add}: ${name}`, "aria-pressed": String(where.get(id) == place) })),
          why && !where.has(id) && h("button", { type: "button", class: "sennit-button icon", "data-key": `refuse-${id}`, title: "Not for me", "aria-label": `${name} is not for me`, onclick: again(() => refused.add(id)) }, icon("x", 18))
        );
        one.dataset.tool = id;
        const facts = [how, ...places.filter(([place]) => there[place]).map(([, { already }]) => already), why?.length && `You chose ${list(why)}`].filter(Boolean);
        one.querySelector(".text").append(h("span", { class: "note why" }, facts.map(fact => `${fact}.`).join(" ")));
        return one;
      };
      const draw = () => {
        const found = Tools.suggest(answers, { placed: [...where.keys()], refused: [...refused] });
        const rest = Tools.TOOLS.filter(tool => !found.some(one => one.tool == tool));
        const put = Object.entries(PLACES).map(([place, { words }]) => [Tools.TOOLS.filter(tool => where.get(tool.id) == place).map(tool => tool.name), words]).filter(([names]) => names.length);
        return [
          h("h1", {}, "Find tools for me"),
          h("p", {}, "Choose what fits, or nothing at all. Your answers are not kept, and nothing changes before you say so."),
          ...Object.entries(Tools.QUESTIONS).map(([question, { name, answers: texts }]) =>
            h(
              "div",
              { role: "group", "aria-label": name },
              h("h2", {}, name),
              h(
                "div",
                { class: "answers" },
                ...Object.entries(texts).map(([id, text]) => {
                  const on = answers[question].includes(id);
                  return button(text, again(() => (answers[question] = on ? answers[question].filter(other => other != id) : [...answers[question], id])), { "data-key": `answer-${id}`, "aria-pressed": String(on) });
                })
              )
            )
          ),
          h("div", { class: "suggested" }, h("h2", {}, "For you"), found.length ? h("ul", { class: "sennit-list" }, ...found.map(line)) : h("p", { class: "note" }, "Your first answer brings the first suggestion.")),
          h("div", { class: "sennit-row" }, button(all ? "Show fewer" : "Show all tools", again(() => (all = !all)), { "data-key": "all-tools", "aria-expanded": String(all) })),
          all && h("div", { class: "rest" }, h("h2", {}, "All tools"), h("ul", { class: "sennit-list" }, ...rest.map(tool => line({ tool })))),
          h("p", { class: "will", role: "status" }, put.length ? `This puts ${put.map(([names, words]) => `${list(names)} ${words}`).join(", and ")}. Nothing else changes.` : "Nothing is chosen, so nothing changes."),
          h(
            "div",
            { class: "sennit-row" },
            button(
              "Put them there",
              () => {
                spaces.closeForm();
                gSennit.say(`${list(put.flatMap(([names]) => names))} ${where.size == 1 ? "is" : "are"} there`, place(where));
              },
              { class: "sennit-button main", "data-key": "tools-take", disabled: !put.length }
            ),
            button("Close", () => spaces.closeForm())
          ),
        ].filter(Boolean);
      };
      const parts = draw();
      spaces.openSheet(parts, parts.find(part => part.matches("[role=group]")).querySelector("button"));
      ({ sheet } = spaces);
      sheet.classList.add("sennit-find-tools");
    },
  };
}
