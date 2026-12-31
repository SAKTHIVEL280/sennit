// TIM-04: "Your day" stays open past midnight. At the next look at the clock it shows the new day.
const D = gSennit.day; await D.open(); await until("the day opens", () => D.head.querySelector("h1")); await wait(500);
const heading = D.head.querySelector("h1"); D.tick(); is("on the same day nothing is drawn again", D.head.querySelector("h1") == heading, true);
D.shownOn = "2020-01-01"; D.tick(); is("on another day the board is drawn again", D.head.querySelector("h1") == heading, false);
S.closeForm();
