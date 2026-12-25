// TIM-03: the date tools of this Firefox give the same answers as those of Node in tests/reminders.mjs.
const { ReminderRules: R } = ChromeUtils.importESModule("resource:///modules/sennit/ReminderRules.sys.mjs");
const found = (at, zone, repeat = "", after = -Infinity) => { const { time, local, clock } = R.next({ at, zone, repeat }, after); return [new Date(time).toISOString().slice(0, 16), local, clock]; };
is("a time that is skipped", found("2027-03-28T02:30", "Europe/Berlin"), ["2027-03-28T01:00", "2027-03-28T03:00", "skipped"]);
is("a time that comes twice", found("2027-10-31T02:30", "Europe/Berlin"), ["2027-10-31T00:30", "2027-10-31T02:30", "twice"]);
is("half an hour on Lord Howe Island", found("2027-10-03T02:10", "Australia/Lord_Howe"), ["2027-10-02T15:30", "2027-10-03T02:30", "skipped"]);
is("the 31st comes back", found("2027-01-31T09:00", "Europe/Berlin", "month", Date.UTC(2027, 1, 28, 12))[1], "2027-03-31T09:00");
is("seven missed ones are one line", R.missed({ at: "2027-01-01T09:00", zone: "Europe/Berlin", repeat: "day" }, Date.UTC(2027, 0, 1), Date.UTC(2027, 0, 7, 12)), { count: 7, last: { time: Date.UTC(2027, 0, 7, 8), local: "2027-01-07T09:00", clock: "" } });
is("a zone that does not exist", R.check({ at: "2027-01-08T09:00", zone: "Mars/Base" }), null);
