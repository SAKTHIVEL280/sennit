/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* The cards of Home, one entry each. Their names, styles and sizes stand in HomeRules.sys.mjs.
 *
 *   icon         its drawing in Icons.sys.mjs
 *   read(card)   what it shows now, as plain data. The card is drawn again only when this changed, so
 *                nothing a person is typing in is ever replaced.
 *   draw(card, data, box)  the elements inside the card. One it gave before stays where it is, so an element
 *                that someone types in is made once and kept in the box
 *   isEmpty()    whether the card stays away for now, because it has nothing to say. null: not known yet, and Home
 *                waits for it, or every card below would jump
 *   every(card)  "second" or "minute" for a card that shows the time, or how many milliseconds it stays right
 */

"use strict";

{
  const { HomeRules } = ChromeUtils.importESModule("resource:///modules/sennit/HomeRules.sys.mjs");
  const { Spaces } = ChromeUtils.importESModule("resource:///modules/sennit/Spaces.sys.mjs");
  const { HomeTimer } = ChromeUtils.importESModule("resource:///modules/sennit/HomeTimer.sys.mjs");
  const { h, spaces, tile } = gSennit;
  const { button } = gSennit.controls;

  const count = (n, one, many) => `${n.toLocaleString(Services.locale.regionalPrefsLocales)} ${n == 1 ? one : many}`;
  const empty = text => h("p", { class: "muted" }, text);
  /** Text in one line. When it does not fit, a tooltip has all of it. */
  const cut = (text, more = "") => h("span", { class: `cut ${more}`, dir: "auto", title: text }, text);
  const list = (...rows) => h("div", { class: "scroll" }, ...rows);

  /** One line of a list that can be pressed. */
  const row = (key, picture, act, ...parts) => h("button", { class: "plain row", "data-key": key, onclick: act }, picture, ...parts);

  /** The icon Firefox saved with the page. Looking it up never asks the website. */
  const siteIcon = url => h("img", { class: "site", src: `page-icon:${url}`, alt: "", width: 16, height: 16 });

  const draw = (tag, attributes, ...children) => {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) {
      element.setAttribute(name, value);
    }
    element.append(...children);
    return element;
  };

  /** Texts for a date, in the language and the format that Windows is set to. */
  const format = (date, options) => new Services.intl.DateTimeFormat(undefined, options).format(date);
  const timeText = (date, { hours = 0, seconds = false, timeZone } = {}) =>
    hours
      ? format(date, {
          hour: hours == 24 ? "2-digit" : "numeric",
          minute: "2-digit",
          second: seconds ? "2-digit" : undefined,
          hourCycle: hours == 24 ? "h23" : "h12",
          timeZone,
        })
      : format(date, { timeStyle: seconds ? "medium" : "short", timeZone });
  const dateText = date => format(date, { weekday: "long", day: "numeric", month: "long" });

  const firstDay = () => {
    const [locale] = Services.locale.regionalPrefsLocales;
    return new Intl.Locale(locale).getWeekInfo().firstDay % 7;
  };

  /** The hour there, and whether it is another day there. Null for a name that is no time zone. */
  const there = (now, timeZone) => {
    try {
      const parts = zone =>
        Object.fromEntries(
          new Intl.DateTimeFormat("en", { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23", timeZone: zone })
            .formatToParts(now)
            .map(({ type, value }) => [type, Number(value)])
        );
      const [a, b] = [parts(timeZone), parts()];
      const days = (Date.UTC(a.year, a.month - 1, a.day) - Date.UTC(b.year, b.month - 1, b.day)) / 864e5;
      return { hour: a.hour, day: { "-1": "Yesterday", 1: "Tomorrow" }[days] ?? "" };
    } catch {
      return null;
    }
  };

  gSennit.timeText = timeText;
  gSennit.cardParts = { count, cut, empty, firstDay, format, list, row, siteIcon };

  gSennit.cards = {
    clock: {
      icon: "clock",
      every: card => (card.seconds && card.style == "digits" ? "second" : "minute"),
      read(card) {
        const now = new Date();
        const hand = { hours: now.getHours(), minutes: now.getMinutes() };
        const text = card.style == "words" ? HomeRules.spoken(hand.hours, hand.minutes) : timeText(now, card);
        return { text, date: dateText(now), ...(card.style == "dial" && hand) };
      },
      draw(card, { text, date, hours, minutes }) {
        const day = h("span", { class: "muted" }, date);
        if (card.style != "dial") {
          return [h("time", { class: `num big ${card.style}` }, text), day];
        }
        const line = (d, turn, more = {}) => draw("path", { d, transform: `rotate(${turn} 50 50)`, ...more });
        const face = h("div", { class: "face" }, day);
        face.prepend(
          draw(
            "svg",
            { class: "dial", viewBox: "3 3 94 94", role: "img", "aria-label": text },
            draw("circle", { cx: 50, cy: 50, r: 46 }),
            ...[0, 90, 180, 270].map(turn => line("M50 8v5", turn)),
            line("M50 50V28", (hours % 12) * 30 + minutes / 2, { class: "hand" }),
            line("M50 50V15", minutes * 6, { class: "hand" })
          )
        );
        return [face];
      },
    },

    timer: {
      icon: "hourglass",
      every: () => HomeTimer.running && (HomeTimer.left % 1000) + 5, // A little late, or it could show the old second again.
      read() {
        const { total, left, running } = HomeTimer;
        const seconds = Math.ceil(left / 1000);
        return { total, seconds, running, begun: running || left < total };
      },
      draw({ style }, { total, seconds, running, begun }, box) {
        // Made once for each style: a button that is replaced every second would lose its press and the focus.
        if (box.timer?.style != style) {
          const time = h("time", { class: "num big", role: "timer" });
          const go = button("timer-go", "", () => (HomeTimer.running ? HomeTimer.pause() : HomeTimer.start()), { class: "sennit-button main" });
          const reset = button("timer-reset", "Reset", () => {
            HomeTimer.reset();
            go.focus(); // This button goes away.
          });
          const focus = button("timer-focus", "Focus", () => gSennit.focus.open());
          const lengths = [5, 25, 50].map(minutes =>
            h("button", { class: "plain num length", "data-key": `timer-${minutes}`, "aria-label": `${minutes} minutes`, onclick: () => HomeTimer.choose(minutes) }, String(minutes))
          );
          const track = { cx: 50, cy: 50, r: 45, pathLength: 1 };
          const rest = style == "ring" ? draw("circle", { ...track, class: "rest" }) : h("span");
          const face =
            style == "ring"
              ? h("div", { class: "ring" }, draw("svg", { viewBox: "3 3 94 94", "aria-hidden": "true" }, draw("circle", track), rest), time)
              : style == "bar"
                ? h("div", {}, time, h("div", { class: "gauge" }, rest))
                : time;
          const parts = [h("div", { class: `timer ${style}` }, face, h("div", { class: "steps" }, go, reset, focus, h("div", { class: "lengths" }, ...lengths)))];
          box.timer = { style, time, go, reset, focus, lengths, rest, parts };
        }
        const { time, go, reset, focus, lengths, rest, parts } = box.timer;
        const part = Math.min(1, (seconds * 1000) / total);
        time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
        go.textContent = running ? "Pause" : begun ? "Resume" : "Start";
        reset.hidden = !begun;
        focus.hidden = !begun || !!gSennit.focus.now;
        for (const length of lengths) {
          length.hidden = begun;
          length.setAttribute("aria-pressed", total == length.textContent * 60000);
        }
        if (style == "ring") {
          rest.setAttribute("stroke-dasharray", `${part} 1`);
        } else {
          rest.style.width = `${part * 100}%`;
        }
        return parts;
      },
    },

    month: {
      icon: "calendar",
      every: () => "minute",
      read(card) {
        const now = new Date();
        const days = HomeRules.month(now, firstDay(), card.style == "week");
        return {
          name: format(now, { dateStyle: "full" }),
          heads: days.slice(0, 7).map(day => format(day, { weekday: "narrow" })),
          days: days.map(day => [
            day.getDate(),
            day.toDateString() == now.toDateString() ? "today" : day.getMonth() == now.getMonth() ? "" : "muted",
          ]),
        };
      },
      draw: (card, { name, heads, days }) => [
        h(
          "div",
          { class: card.style == "week" ? "month one-week" : "month", role: "img", "aria-label": name },
          ...heads.map(head => h("span", { class: "small muted" }, head)),
          ...days.map(([day, more]) => h("span", { class: `num ${more}` }, h("span", {}, day)))
        ),
      ],
    },

    zones: {
      icon: "world",
      every: () => "minute",
      read(card) {
        const now = new Date();
        return card.zones
          .map(zone => [zone, there(now, zone)])
          .filter(([, place]) => place)
          .map(([zone, place]) => ({ ...place, city: gSennit.cityOf(zone), time: timeText(now, { timeZone: zone }) }));
      },
      draw(card, cities) {
        const hours = now =>
          h(
            "span",
            { class: "hours", "aria-hidden": "true" },
            ...Array.from({ length: 24 }, (_, hour) =>
              h("i", { class: hour == now ? "here" : hour > 7 && hour < 20 ? "light" : "" })
            )
          );
        return cities.length
          ? [
              h(
                "div",
                { class: "scroll cities" },
                ...cities.map(({ city, day, hour, time }) =>
                  h(
                    "div",
                    { class: "line" },
                    h("span", { class: "city" }, h("span", {}, city), day && h("span", { class: "small muted" }, ` ${day}`)),
                    card.style == "day" && hours(hour),
                    h("span", { class: "num" }, time)
                  )
                )
              ),
            ]
          : [empty("No city chosen.")];
      },
    },

    calc: {
      icon: "calculator",
      read: () => null,
      draw(card) {
        const field = h("input", {
          class: "sennit-field num",
          "aria-label": "Calculation",
          placeholder: "366 - 263",
          autocomplete: "off",
          maxlength: 200,
          dir: "ltr",
          oninput: () => (answer.textContent = HomeRules.sum(field.value)),
        });
        const answer = h("output", { class: "num big", "aria-live": "polite" });
        const names = { "÷": "divide", "×": "times", "−": "minus", "+": "plus", C: "Clear", ".": "point" };
        const press = key => {
          const sign = "÷×−+".includes(key);
          field.value = key == "C" ? "" : field.value + (sign ? ` ${key} ` : key);
          answer.textContent = HomeRules.sum(field.value);
        };
        return [
          field,
          answer,
          card.style == "keys" &&
            h(
              "div",
              { class: "keys" },
              ...[..."789÷456×123−0.C+"].map(key =>
                h("button", { class: "plain num", "aria-label": names[key] ?? key, onclick: () => press(key) }, key)
              )
            ),
        ];
      },
    },

    spaces: {
      icon: "layout-sidebar",
      read: card =>
        Spaces.all
          .filter(space => space.id != spaces.now.id)
          .map(space => ({ id: space.id, name: space.name, icon: space.icon, color: space.color, open: spaces.openCount(space), step: card.style == "steps" ? gSennit.nextStep?.(space.id) : "" })),
      draw: (card, others) =>
        others.length
          ? [
              list(
                ...others.map(space =>
                  row(
                    space.id,
                    tile(space),
                    () => spaces.switchTo(Spaces.get(space.id)),
                    cut(space.name),
                    card.style == "steps" && cut(space.step || count(space.open, "open tab", "open tabs"), "muted end")
                  )
                )
              ),
            ]
          : [empty("This is your only Space.")],
    },

    closed: {
      icon: "history",
      read: () =>
        SessionStore.getClosedTabDataForWindow(window)
          .map(({ closedId, title, state }) => ({ closedId, title, url: state.entries[state.index - 1]?.url ?? "" }))
          .filter(({ url }) => url && !url.startsWith("about:"))
          .slice(0, 20),
      draw: (card, tabs) =>
        tabs.length
          ? [
              list(
                ...tabs.map(({ closedId, title, url }) =>
                  row(closedId, siteIcon(url), () => SessionStore.undoCloseById(closedId, false, window), cut(title || url))
                )
              ),
            ]
          : [empty("Nothing closed yet.")],
    },
  };

  /** Says that the timer is over in the window the person looks at, or in the first one they come back to. */
  gSennit.tellTimer = () => {
    if (!HomeTimer.over || Services.focus.activeWindow != window || PrivateBrowsingUtils.isWindowPrivate(window)) {
      return;
    }
    const { total, at } = HomeTimer.takeOver();
    const minutes = Math.round(total / 60000);
    const what = minutes ? `Your ${minutes} minutes` : "Your timer";
    const then = new Date(at);
    const today = then.toDateString() == new Date().toDateString();
    const late = Date.now() - at > 60000 && (today ? `at ${timeText(then)}` : `on ${format(then, { dateStyle: "medium", timeStyle: "short" })}`);
    gSennit.say(late ? `${what} ended ${late}` : minutes ? `${what} are over` : `${what} is over`);
  };
  const stop = HomeTimer.listen(() => {
    if (gSennit.home.page) {
      gSennit.home.refresh();
    }
    gSennit.tellTimer();
  });
  window.addEventListener("activate", gSennit.tellTimer);
  window.addEventListener("unload", stop, { once: true });

  /** “America/New_York” is “New York”. */
  gSennit.cityOf = zone => zone.split("/").at(-1).replaceAll("_", " ");
}
