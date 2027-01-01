/* Icons for Spaces and containers: Tabler Icons, outline style. https://github.com/tabler/tabler-icons
 *
 * MIT License. Copyright (c) 2020-2026 Pawel Kuna
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
 * associated documentation files (the "Software"), to deal in the Software without restriction,
 * including without limitation the rights to use, copy, modify, merge, publish, distribute,
 * sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or
 * substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT
 * NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
 * DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. */

/** Topic, then name: the drawing on a 24 by 24 grid, and words to find it by. */
export const ICON_GROUPS = {
 "Study and work": {
  "school": [
   "<path d=\"M22 9l-10 -4l-10 4l10 4l10 -4v6\"/><path d=\"M6 10.6v5.4a6 3 0 0 0 12 0v-5.4\"/>",
   "map graduation education student mortarboard university college academic hat"
  ],
  "book-2": [
   "<path d=\"M19 4v16h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12\"/><path d=\"M19 16h-12a2 2 0 0 0 -2 2\"/><path d=\"M9 8h6\"/>",
   "document read reading library education study literature novel ebook"
  ],
  "books": [
   "<path d=\"M5 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14\"/><path d=\"M9 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14\"/><path d=\"M5 8h4\"/><path d=\"M9 16h4\"/><path d=\"M13.803 4.56l2.184 -.53c.562 -.135 1.133 .19 1.282 .732l3.695 13.418a1.02 1.02 0 0 1 -.634 1.219l-.133 .041l-2.184 .53c-.562 .135 -1.133 -.19 -1.282 -.732l-3.695 -13.418a1.02 1.02 0 0 1 .634 -1.219l.133 -.041\"/><path d=\"M14 9l4 -1\"/><path d=\"M16 16l3.923 -.98\"/>",
   "document library reading education study literature bookshelf book-stack reading-list"
  ],
  "notebook": [
   "<path d=\"M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-11a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1m3 0v18\"/><path d=\"M13 8l2 0\"/><path d=\"M13 12l2 0\"/>",
   "document notepad journal diary book notes writing study planner"
  ],
  "pencil": [
   "<path d=\"M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4\"/><path d=\"M13.5 6.5l4 4\"/>",
   "design edit write draw modify pen compose update change"
  ],
  "notes": [
   "<path d=\"M5 5a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2l0 -14\"/><path d=\"M9 7l6 0\"/><path d=\"M9 11l6 0\"/><path d=\"M9 15l4 0\"/>",
   "document notepad memo document list text to-do writing page"
  ],
  "file-text": [
   "<path d=\"M14 3v4a1 1 0 0 0 1 1h4\"/><path d=\"M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2\"/><path d=\"M9 9l1 0\"/><path d=\"M9 13l6 0\"/><path d=\"M9 17l6 0\"/>",
   "document text document txt doc article page notes file"
  ],
  "folder": [
   "<path d=\"M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2\"/>",
   "document folder directory dir files archive project category organize"
  ],
  "briefcase": [
   "<path d=\"M3 9a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -9\"/><path d=\"M8 7v-2a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v2\"/><path d=\"M12 12l0 .01\"/><path d=\"M3 13a20 20 0 0 0 18 0\"/>",
   "design briefcase business work job portfolio bag office suitcase"
  ],
  "calculator": [
   "<path d=\"M4 5a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -14\"/><path d=\"M8 8a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1v1a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1l0 -1\"/><path d=\"M8 14l0 .01\"/><path d=\"M12 14l0 .01\"/><path d=\"M16 14l0 .01\"/><path d=\"M8 17l0 .01\"/><path d=\"M12 17l0 .01\"/><path d=\"M16 17l0 .01\"/>",
   "devices calculator math calculate calculation accounting arithmetic numbers finance"
  ],
  "certificate": [
   "<path d=\"M12 15a3 3 0 1 0 6 0a3 3 0 1 0 -6 0\"/><path d=\"M13 17.5v4.5l2 -1.5l2 1.5v-4.5\"/><path d=\"M10 19h-5a2 2 0 0 1 -2 -2v-10c0 -1.1 .9 -2 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -1 1.73\"/><path d=\"M6 9l12 0\"/><path d=\"M6 12l3 0\"/><path d=\"M6 15l2 0\"/>",
   "document certificate diploma award document license qualification achievement credential"
  ],
  "backpack": [
   "<path d=\"M5 18v-6a6 6 0 0 1 6 -6h2a6 6 0 0 1 6 6v6a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3\"/><path d=\"M10 6v-1a2 2 0 1 1 4 0v1\"/><path d=\"M9 21v-4a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v4\"/><path d=\"M11 10h2\"/>",
   "e-commerce bag rucksack school travel hiking luggage schoolbag knapsack"
  ],
  "abacus": [
   "<path d=\"M5 3v18\"/><path d=\"M19 21v-18\"/><path d=\"M5 7h14\"/><path d=\"M5 15h14\"/><path d=\"M8 13v4\"/><path d=\"M11 13v4\"/><path d=\"M16 13v4\"/><path d=\"M14 5v4\"/><path d=\"M11 5v4\"/><path d=\"M8 5v4\"/><path d=\"M3 21h18\"/>",
   "math counting calculation math mathematics calculator count beads arithmetic"
  ],
  "microscope": [
   "<path d=\"M5 21h14\"/><path d=\"M6 18h2\"/><path d=\"M7 18v3\"/><path d=\"M9 11l3 3l6 -6l-3 -3l-6 6\"/><path d=\"M10.5 12.5l-1.5 1.5\"/><path d=\"M17 3l3 3\"/><path d=\"M12 21a6 6 0 0 0 3.715 -10.712\"/>",
   "health science laboratory lab biology research experiment magnify microbiology"
  ],
  "atom": [
   "<path d=\"M12 12v.01\"/><path d=\"M19.071 4.929c-1.562 -1.562 -6 .337 -9.9 4.243c-3.905 3.905 -5.804 8.337 -4.242 9.9c1.562 1.561 6 -.338 9.9 -4.244c3.905 -3.905 5.804 -8.337 4.242 -9.9\"/><path d=\"M4.929 4.929c-1.562 1.562 .337 6 4.243 9.9c3.905 3.905 8.337 5.804 9.9 4.242c1.561 -1.562 -.338 -6 -4.244 -9.9c-3.905 -3.905 -8.337 -5.804 -9.9 -4.242\"/>",
   "nature science physics chemistry nuclear molecule electron react laboratory"
  ],
  "flask": [
   "<path d=\"M9 3l6 0\"/><path d=\"M10 9l4 0\"/><path d=\"M10 3v6l-4 11a.7 .7 0 0 0 .5 1h11a.7 .7 0 0 0 .5 -1l-4 -11v-6\"/>",
   "health flask lab laboratory chemistry science experiment beta test"
  ],
  "telescope": [
   "<path d=\"M6 21l6 -5l6 5\"/><path d=\"M12 13v8\"/><path d=\"M3.294 13.678l.166 .281c.52 .88 1.624 1.265 2.605 .91l14.242 -5.165a1.023 1.023 0 0 0 .565 -1.456l-2.62 -4.705a1.087 1.087 0 0 0 -1.447 -.42l-.056 .032l-12.694 7.618c-1.02 .613 -1.357 1.897 -.76 2.905l-.001 0\"/><path d=\"M14 5l3 5.5\"/>",
   "system astronomy space stars observe observatory explore discover telescopic"
  ],
  "code": [
   "<path d=\"M7 8l-4 4l4 4\"/><path d=\"M17 8l4 4l-4 4\"/><path d=\"M14 4l-4 16\"/>",
   "text brackets angle-brackets html source programming developer coding embed"
  ],
  "terminal": [
   "<path d=\"M5 7l5 5l-5 5\"/><path d=\"M12 19l7 0\"/>",
   "development console command-line cli shell prompt bash cmd command"
  ],
  "device-laptop": [
   "<path d=\"M3 19l18 0\"/><path d=\"M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8\"/>",
   "devices laptop notebook macbook computer pc portable workstation screen"
  ],
  "chart-dots": [
   "<path d=\"M3 3v18h18\"/><path d=\"M7 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M17 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M12 15a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M10.16 10.62l2.34 2.88\"/><path d=\"M15.088 13.328l2.837 -4.586\"/>",
   "charts chart graph statistics analytics data report diagram dots"
  ],
  "language": [
   "<path d=\"M9 6.371c0 4.418 -2.239 6.629 -5 6.629\"/><path d=\"M4 6.371h7\"/><path d=\"M5 9c0 2.144 2.252 3.908 6 4\"/><path d=\"M12 20l4 -9l4 9\"/><path d=\"M19.1 18h-6.2\"/><path d=\"M6.694 3l.793 .582\"/>",
   "text language translate translation localization i18n multilingual locale internationalization"
  ]
 },
 "Home and places": {
  "home": [
   "<path d=\"M5 12l-2 0l9 -9l9 9l-2 0\"/><path d=\"M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7\"/><path d=\"M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6\"/>",
   "buildings home house homepage main start dashboard building residence"
  ],
  "home-search": [
   "<path d=\"M21 12l-9 -9l-9 9h2v7a2 2 0 0 0 2 2h4.7\"/><path d=\"M9 21v-6a2 2 0 0 1 2 -2h2\"/><path d=\"M15 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0\"/><path d=\"M20.2 20.2l1.8 1.8\"/>",
   "buildings home house homepage building residence real-estate search find"
  ],
  "building": [
   "<path d=\"M3 21l18 0\"/><path d=\"M9 8l1 0\"/><path d=\"M9 12l1 0\"/><path d=\"M9 16l1 0\"/><path d=\"M14 8l1 0\"/><path d=\"M14 12l1 0\"/><path d=\"M14 16l1 0\"/><path d=\"M5 21v-16a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v16\"/>",
   "buildings building office city architecture skyscraper real-estate company apartment"
  ],
  "key": [
   "<path d=\"M16.555 3.843l3.602 3.602a2.877 2.877 0 0 1 0 4.069l-2.643 2.643a2.877 2.877 0 0 1 -4.069 0l-.301 -.301l-6.558 6.558a2 2 0 0 1 -1.239 .578l-.175 .008h-1.172a1 1 0 0 1 -.993 -.883l-.007 -.117v-1.172a2 2 0 0 1 .467 -1.284l.119 -.13l.414 -.414h2v-2h2v-2l2.144 -2.144l-.301 -.301a2.877 2.877 0 0 1 0 -4.069l2.643 -2.643a2.877 2.877 0 0 1 4.069 0\"/><path d=\"M15 9h.01\"/>",
   "design key password login access authentication unlock security credential"
  ],
  "lamp": [
   "<path d=\"M9 20h6\"/><path d=\"M12 20v-8\"/><path d=\"M5 12h14l-4 -8h-6l-4 8\"/>",
   "design lamp light desk-lamp lighting bulb room furniture decoration"
  ],
  "bed": [
   "<path d=\"M5 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M22 17v-3h-20\"/><path d=\"M2 8v9\"/><path d=\"M12 14h10v-2a3 3 0 0 0 -3 -3h-7v5\"/>",
   "map sleep bedroom hotel rest night furniture accommodation"
  ],
  "sofa": [
   "<path d=\"M4 11a2 2 0 0 1 2 2v1h12v-1a2 2 0 1 1 4 0v5a1 1 0 0 1 -1 1h-18a1 1 0 0 1 -1 -1v-5a2 2 0 0 1 2 -2\"/><path d=\"M4 11v-3a3 3 0 0 1 3 -3h10a3 3 0 0 1 3 3v3\"/><path d=\"M12 5v9\"/>",
   "buildings couch settee furniture living-room lounge seat home sofa"
  ],
  "bath": [
   "<path d=\"M4 12h16a1 1 0 0 1 1 1v3a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4v-3a1 1 0 0 1 1 -1\"/><path d=\"M6 12v-7a2 2 0 0 1 2 -2h3v2.25\"/><path d=\"M4 21l1 -1.5\"/><path d=\"M20 21l-1 -1.5\"/>",
   "buildings bathtub bathroom shower spa hotel wash tub bathing"
  ],
  "stairs": [
   "<path d=\"M22 5h-5v5h-5v5h-5v5h-5\"/>",
   "map staircase stairway steps floor building stair climb level"
  ],
  "tools": [
   "<path d=\"M3 21h4l13 -13a1.5 1.5 0 0 0 -4 -4l-13 13v4\"/><path d=\"M14.5 5.5l4 4\"/><path d=\"M12 8l-5 -5l-4 4l5 5\"/><path d=\"M7 8l-1.5 1.5\"/><path d=\"M16 12l5 5l-4 4l-5 -5\"/><path d=\"M16 17l-1.5 1.5\"/>",
   "design tools pencil ruler design draw sketch draft drafting"
  ],
  "hammer": [
   "<path d=\"M11.414 10l-7.383 7.418a2.091 2.091 0 0 0 0 2.967a2.11 2.11 0 0 0 2.976 0l7.407 -7.385\"/><path d=\"M18.121 15.293l2.586 -2.586a1 1 0 0 0 0 -1.414l-7.586 -7.586a1 1 0 0 0 -1.414 0l-2.586 2.586a1 1 0 0 0 0 1.414l7.586 7.586a1 1 0 0 0 1.414 0\"/>",
   "design hammer tool repair build construction fix diy hardware"
  ],
  "map-2": [
   "<path d=\"M12 18.5l-3 -1.5l-6 3v-13l6 -3l6 3l6 -3v7.5\"/><path d=\"M9 4v13\"/><path d=\"M15 7v5.5\"/><path d=\"M21.121 20.121a3 3 0 1 0 -4.242 0c.418 .419 1.125 1.045 2.121 1.879c1.051 -.89 1.759 -1.516 2.121 -1.879\"/><path d=\"M19 18v.01\"/>",
   "map map navigation location pin marker travel geography directions"
  ],
  "world": [
   "<path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0\"/><path d=\"M3.6 9h16.8\"/><path d=\"M3.6 15h16.8\"/><path d=\"M11.5 3a17 17 0 0 0 0 18\"/><path d=\"M12.5 3a17 17 0 0 1 0 18\"/>",
   "map globe earth world internet global web international language"
  ],
  "compass": [
   "<path d=\"M8 16l2 -6l6 -2l-2 6l-6 2\"/><path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/><path d=\"M12 3l0 2\"/><path d=\"M12 19l0 2\"/><path d=\"M3 12l2 0\"/><path d=\"M19 12l2 0\"/>",
   "map compass navigation direction explore discover north travel orientation"
  ],
  "anchor": [
   "<path d=\"M12 9v12m-8 -8a8 8 0 0 0 16 0m1 0h-2m-14 0h-2\"/><path d=\"M9 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0\"/>",
   "map ship boat marine nautical sea harbor port sailor"
  ],
  "flag": [
   "<path d=\"M5 5a5 5 0 0 1 7 0a5 5 0 0 0 7 0v9a5 5 0 0 1 -7 0a5 5 0 0 0 -7 0v-9\"/><path d=\"M5 21v-7\"/>",
   "map flag report banner milestone mark country goal nation"
  ],
  "beach": [
   "<path d=\"M17.553 16.75a7.5 7.5 0 0 0 -10.606 0\"/><path d=\"M18 3.804a6 6 0 0 0 -8.196 2.196l10.392 6a6 6 0 0 0 -2.196 -8.196\"/><path d=\"M16.732 10c1.658 -2.87 2.225 -5.644 1.268 -6.196c-.957 -.552 -3.075 1.326 -4.732 4.196\"/><path d=\"M15 9l-3 5.196\"/><path d=\"M3 19.25a2.4 2.4 0 0 1 1 -.25a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 1 .25\"/>",
   "map umbrella parasol summer vacation holiday sea sun travel"
  ],
  "campfire": [
   "<path d=\"M4 21l16 -4\"/><path d=\"M20 21l-16 -4\"/><path d=\"M12 15a4 4 0 0 0 4 -4c0 -3 -2 -3 -2 -8c-4 2 -6 5 -6 8a4 4 0 0 0 4 4\"/>",
   "map campfire bonfire fire camping camp flame outdoor wood"
  ],
  "tent": [
   "<path d=\"M11 14l4 6h6l-9 -16l-9 16h6l4 -6\"/>",
   "map camping camp outdoor hiking travel vacation adventure campsite"
  ]
 },
 "Travel": {
  "plane": [
   "<path d=\"M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2 -7h-4l-2 2h-3l2 -4l-2 -4h3l2 2h4l-2 -7h3l4 7\"/>",
   "vehicles airplane aeroplane flight aircraft travel airport trip fly"
  ],
  "train": [
   "<path d=\"M21 13c0 -3.87 -3.37 -7 -10 -7h-8\"/><path d=\"M3 15h16a2 2 0 0 0 2 -2\"/><path d=\"M3 6v5h17.5\"/><path d=\"M3 11v4\"/><path d=\"M8 11v-5\"/><path d=\"M13 11v-4.5\"/><path d=\"M3 19h18\"/>",
   "vehicles train railway rail locomotive metro transport travel railroad"
  ],
  "bus": [
   "<path d=\"M4 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M16 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M4 17h-2v-11a1 1 0 0 1 1 -1h14a5 7 0 0 1 5 7v5h-2m-4 0h-8\"/><path d=\"M16 5l1.5 7l4.5 0\"/><path d=\"M2 10l15 0\"/><path d=\"M7 5l0 5\"/><path d=\"M12 5l0 5\"/>",
   "vehicles bus public-transport transit transportation vehicle travel coach school-bus"
  ],
  "car": [
   "<path d=\"M5 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M15 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M5 17h-2v-6l2 -5h9l4 5h1a2 2 0 0 1 2 2v4h-2m-4 0h-6m-6 -6h15m-6 0v-5\"/>",
   "vehicles car vehicle automobile auto drive transport travel sedan"
  ],
  "bike": [
   "<path d=\"M2 18a3 3 0 1 0 6 0a3 3 0 0 0 -6 0\"/><path d=\"M16 18a3 3 0 1 0 6 0a3 3 0 0 0 -6 0\"/><path d=\"M12 19v-4l-3 -3l5 -4l2 3h3\"/><path d=\"M13.007 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/>",
   "vehicles bicycle cycling cycle ride transport vehicle bike-lane mountain-bike"
  ],
  "ship": [
   "<path d=\"M2 20a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1\"/><path d=\"M4 18l-1 -5h18l-2 4\"/><path d=\"M5 13v-6h8l4 6\"/><path d=\"M7 7v-4h-1\"/>",
   "vehicles boat cruise ship ferry vessel sea ocean shipping"
  ],
  "sailboat": [
   "<path d=\"M2 20a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1\"/><path d=\"M4 18l-1 -3h18l-1 3\"/><path d=\"M11 12h7l-7 -9v9\"/><path d=\"M8 7l-2 5\"/>",
   "vehicles boat sail sailing yacht ship sea ocean sailboat"
  ],
  "rocket": [
   "<path d=\"M4 13a8 8 0 0 1 7 7a6 6 0 0 0 3 -5a9 9 0 0 0 6 -8a3 3 0 0 0 -3 -3a9 9 0 0 0 -8 6a6 6 0 0 0 -5 3\"/><path d=\"M7 14a6 6 0 0 0 -3 6a6 6 0 0 0 6 -3\"/><path d=\"M14 9a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/>",
   "map launch startup space spaceship deploy boost fast release"
  ],
  "ambulance": [
   "<path d=\"M5 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M15 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M5 17h-2v-11a1 1 0 0 1 1 -1h9v12m-4 0h6m4 0h2v-6h-8m0 -5h5l3 5\"/><path d=\"M6 10h4m-2 -2v4\"/>",
   "vehicles emergency hospital medical paramedic rescue vehicle 911 health"
  ]
 },
 "Nature and food": {
  "plant-2": [
   "<path d=\"M2 9a10 10 0 1 0 20 0\"/><path d=\"M12 19a10 10 0 0 1 10 -10\"/><path d=\"M2 9a10 10 0 0 1 10 10\"/><path d=\"M12 4a9.7 9.7 0 0 1 2.99 7.5\"/><path d=\"M9.01 11.5a9.7 9.7 0 0 1 2.99 -7.5\"/>",
   "nature tree bonsai potted-plant houseplant pot leaf green nature"
  ],
  "leaf": [
   "<path d=\"M5 21c.5 -4.5 2.5 -8 7 -10\"/><path d=\"M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3l.014 0\"/>",
   "nature leaf nature plant eco green ecology environment organic"
  ],
  "tree": [
   "<path d=\"M12 13l-2 -2\"/><path d=\"M12 12l2 -2\"/><path d=\"M12 21v-13\"/><path d=\"M9.824 16a3 3 0 0 1 -2.743 -3.69a3 3 0 0 1 .304 -4.833a3 3 0 0 1 4.615 -3.707a3 3 0 0 1 4.614 3.707a3 3 0 0 1 .305 4.833a3 3 0 0 1 -2.919 3.695h-4l-.176 -.005\"/>",
   "map tree nature forest park plant wood woods oak"
  ],
  "flower": [
   "<path d=\"M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0\"/><path d=\"M12 2a3 3 0 0 1 3 3c0 .562 -.259 1.442 -.776 2.64l-.724 1.36l1.76 -1.893c.499 -.6 .922 -1 1.27 -1.205a2.968 2.968 0 0 1 4.07 1.099a3.011 3.011 0 0 1 -1.09 4.098c-.374 .217 -.99 .396 -1.846 .535l-2.664 .366l2.4 .326c1 .145 1.698 .337 2.11 .576a3.011 3.011 0 0 1 1.09 4.098a2.968 2.968 0 0 1 -4.07 1.098c-.348 -.202 -.771 -.604 -1.27 -1.205l-1.76 -1.893l.724 1.36c.516 1.199 .776 2.079 .776 2.64a3 3 0 0 1 -6 0c0 -.562 .259 -1.442 .776 -2.64l.724 -1.36l-1.76 1.893c-.499 .601 -.922 1 -1.27 1.205a2.968 2.968 0 0 1 -4.07 -1.098a3.011 3.011 0 0 1 1.09 -4.098c.374 -.218 .99 -.396 1.846 -.536l2.664 -.366l-2.4 -.325c-1 -.145 -1.698 -.337 -2.11 -.576a3.011 3.011 0 0 1 -1.09 -4.099a2.968 2.968 0 0 1 4.07 -1.099c.348 .203 .771 .604 1.27 1.205l1.76 1.894c-1 -2.292 -1.5 -3.625 -1.5 -4a3 3 0 0 1 3 -3\"/>",
   "nature flower blossom bloom plant garden rose spring nature"
  ],
  "mountain": [
   "<path d=\"M3 20h18l-6.921 -14.612a2.3 2.3 0 0 0 -4.158 0l-6.921 14.612\"/><path d=\"M7.5 11l2 2.5l2.5 -2.5l2 3l2.5 -2\"/>",
   "nature mountains peak hill landscape hiking climbing nature outdoor"
  ],
  "sun": [
   "<path d=\"M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0\"/><path d=\"M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7\"/>",
   "weather light-mode light theme day brightness weather sunny bright"
  ],
  "moon": [
   "<path d=\"M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454l0 .008\"/>",
   "weather night dark-mode dark theme crescent sleep lunar evening"
  ],
  "cloud": [
   "<path d=\"M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878\"/>",
   "weather weather cloudy cloud-storage online server sync internet overcast"
  ],
  "snowflake": [
   "<path d=\"M10 4l2 1l2 -1\"/><path d=\"M12 2v6.5l3 1.72\"/><path d=\"M17.928 6.268l.134 2.232l1.866 1.232\"/><path d=\"M20.66 7l-5.629 3.25l.01 3.458\"/><path d=\"M19.928 14.268l-1.866 1.232l-.134 2.232\"/><path d=\"M20.66 17l-5.629 -3.25l-2.99 1.738\"/><path d=\"M14 20l-2 -1l-2 1\"/><path d=\"M12 22v-6.5l-3 -1.72\"/><path d=\"M6.072 17.732l-.134 -2.232l-1.866 -1.232\"/><path d=\"M3.34 17l5.629 -3.25l-.01 -3.458\"/><path d=\"M4.072 9.732l1.866 -1.232l.134 -2.232\"/><path d=\"M3.34 7l5.629 3.25l2.99 -1.738\"/>",
   "weather snow winter cold frost freeze ice christmas snowflake"
  ],
  "umbrella": [
   "<path d=\"M4 12a8 8 0 0 1 16 0l-16 0\"/><path d=\"M12 12v6a2 2 0 0 0 4 0\"/>",
   "weather umbrella rain weather protection insurance parasol shelter rainy"
  ],
  "dog": [
   "<path d=\"M11 5h2\"/><path d=\"M19 12c-.667 5.333 -2.333 8 -5 8h-4c-2.667 0 -4.333 -2.667 -5 -8\"/><path d=\"M11 16c0 .667 .333 1 1 1s1 -.333 1 -1h-2\"/><path d=\"M12 18v2\"/><path d=\"M10 11v.01\"/><path d=\"M14 11v.01\"/><path d=\"M5 4l6 .97l-6.238 6.688a1.021 1.021 0 0 1 -1.41 .111a.953 .953 0 0 1 -.327 -.954l1.975 -6.815\"/><path d=\"M19 4l-6 .97l6.238 6.688c.358 .408 .989 .458 1.41 .111a.953 .953 0 0 0 .327 -.954l-1.975 -6.815\"/>",
   "animals dog puppy pet animal canine doggy veterinary paw"
  ],
  "cat": [
   "<path d=\"M20 3v10a8 8 0 1 1 -16 0v-10l3.432 3.432a7.963 7.963 0 0 1 4.568 -1.432c1.769 0 3.403 .574 4.728 1.546l3.272 -3.546\"/><path d=\"M2 16h5l-4 4\"/><path d=\"M22 16h-5l4 4\"/><path d=\"M11 16a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M9 11v.01\"/><path d=\"M15 11v.01\"/>",
   "animals cat kitten kitty pet animal feline meow kitty-cat"
  ],
  "fish": [
   "<path d=\"M16.69 7.44a6.973 6.973 0 0 0 -1.69 4.56c0 1.747 .64 3.345 1.699 4.571\"/><path d=\"M2 9.504c7.715 8.647 14.75 10.265 20 2.498c-5.25 -7.761 -12.285 -6.142 -20 2.504\"/><path d=\"M18 11v.01\"/><path d=\"M11.5 10.5c-.667 1 -.667 2 0 3\"/>",
   "animals fish seafood sea ocean aquarium fishing food animal"
  ],
  "bug": [
   "<path d=\"M9 9v-1a3 3 0 0 1 6 0v1\"/><path d=\"M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3\"/><path d=\"M3 13l4 0\"/><path d=\"M17 13l4 0\"/><path d=\"M12 20l0 -6\"/><path d=\"M4 19l3.35 -2\"/><path d=\"M20 19l-3.35 -2\"/><path d=\"M4 7l3.75 2.4\"/><path d=\"M20 7l-3.75 2.4\"/>",
   "development bug debug error issue insect beetle problem fix"
  ],
  "egg": [
   "<path d=\"M19 14.083c0 4.154 -2.966 6.74 -7 6.917c-4.2 0 -7 -2.763 -7 -6.917c0 -5.538 3.5 -11.09 7 -11.083c3.5 .007 7 5.545 7 11.083\"/>",
   "food egg food breakfast easter chicken protein cooking oval"
  ],
  "bread": [
   "<path d=\"M18 4a3 3 0 0 1 2 5.235v8.765a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-8.764a3 3 0 0 1 1.824 -5.231h12.176v-.005\"/>",
   "food bread loaf toast bakery food breakfast sandwich baguette"
  ],
  "chef-hat": [
   "<path d=\"M12 3c1.918 0 3.52 1.35 3.91 3.151a4 4 0 0 1 2.09 7.723l0 7.126h-12v-7.126a4 4 0 1 1 2.092 -7.723a4 4 0 0 1 3.908 -3.151\"/><path d=\"M6.161 17.009l11.839 -.009\"/>",
   "food chef cook cooking kitchen restaurant toque culinary food"
  ],
  "pizza": [
   "<path d=\"M12 21.5c-3.04 0 -5.952 -.714 -8.5 -1.983l8.5 -16.517l8.5 16.517a19.09 19.09 0 0 1 -8.5 1.983\"/><path d=\"M5.38 15.866a14.94 14.94 0 0 0 6.815 1.634a14.944 14.944 0 0 0 6.502 -1.479\"/><path d=\"M13 11.01v-.01\"/><path d=\"M11 14v-.01\"/>",
   "food pizza-slice slice food fast-food italian cheese pepperoni restaurant"
  ],
  "coffee": [
   "<path d=\"M3 14c.83 .642 2.077 1.017 3.5 1c1.423 .017 2.67 -.358 3.5 -1c.83 -.642 2.077 -1.017 3.5 -1c1.423 -.017 2.67 .358 3.5 1\"/><path d=\"M8 3a2.4 2.4 0 0 0 -1 2a2.4 2.4 0 0 0 1 2\"/><path d=\"M12 3a2.4 2.4 0 0 0 -1 2a2.4 2.4 0 0 0 1 2\"/><path d=\"M3 10h14v5a6 6 0 0 1 -6 6h-2a6 6 0 0 1 -6 -6v-5\"/><path d=\"M16.746 16.726a3 3 0 1 0 .252 -5.555\"/>",
   "food coffee cup mug cafe espresso latte hot-drink tea"
  ],
  "cup": [
   "<path d=\"M5 11h14v-3h-14l0 3\"/><path d=\"M17.5 11l-1.5 10h-8l-1.5 -10\"/><path d=\"M6 8v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1\"/><path d=\"M15 5v-2\"/>",
   "food cup mug drink tea coffee beverage glass water"
  ],
  "soup": [
   "<path d=\"M4 11h16a1 1 0 0 1 1 1v.5c0 1.5 -2.517 5.573 -4 6.5v1a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-1c-1.687 -1.054 -4 -5 -4 -6.5v-.5a1 1 0 0 1 1 -1\"/><path d=\"M12 4a2.4 2.4 0 0 0 -1 2a2.4 2.4 0 0 0 1 2\"/><path d=\"M16 4a2.4 2.4 0 0 0 -1 2a2.4 2.4 0 0 0 1 2\"/><path d=\"M8 4a2.4 2.4 0 0 0 -1 2a2.4 2.4 0 0 0 1 2\"/>",
   "food bowl soup food meal hot ramen"
  ],
  "bowl": [
   "<path d=\"M4 8h16a1 1 0 0 1 1 1v.5c0 1.5 -2.517 5.573 -4 6.5v1a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-1c-1.687 -1.054 -4 -5 -4 -6.5v-.5a1 1 0 0 1 1 -1\"/>",
   "food dish food soup kitchen meal cereal salad-bowl dinner"
  ],
  "cake": [
   "<path d=\"M3 20h18v-8a3 3 0 0 0 -3 -3h-12a3 3 0 0 0 -3 3v8\"/><path d=\"M3 14.803c.312 .135 .654 .204 1 .197a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1c.35 .007 .692 -.062 1 -.197\"/><path d=\"M12 4l1.465 1.638a2 2 0 1 1 -3.015 .099l1.55 -1.737\"/>",
   "food cake birthday party celebration dessert sweet bakery anniversary"
  ],
  "apple": [
   "<path d=\"M4 11.319c0 3.102 .444 5.319 2.222 7.978c1.351 1.797 3.156 2.247 5.08 .988c.426 -.268 .97 -.268 1.397 0c1.923 1.26 3.728 .809 5.079 -.988c1.778 -2.66 2.222 -4.876 2.222 -7.977c0 -2.661 -1.99 -5.32 -4.444 -5.32c-1.267 0 -2.41 .693 -3.22 1.44a.5 .5 0 0 1 -.672 0c-.809 -.746 -1.953 -1.44 -3.22 -1.44c-2.454 0 -4.444 2.66 -4.444 5.319\"/><path d=\"M7 12c0 -1.47 .454 -2.34 1.5 -3\"/><path d=\"M12 7c0 -1.2 .867 -4 3 -4\"/>",
   "food fruit food healthy fresh diet vegetarian nutrition snack"
  ],
  "carrot": [
   "<path d=\"M3 21s9.834 -3.489 12.684 -6.34a4.487 4.487 0 0 0 0 -6.344a4.483 4.483 0 0 0 -6.342 0c-2.86 2.861 -6.347 12.689 -6.347 12.689l.005 -.005\"/><path d=\"M9 13l-1.5 -1.5\"/><path d=\"M16 14l-2 -2\"/><path d=\"M22 8s-1.14 -2 -3 -2c-1.406 0 -3 2 -3 2s1.14 2 3 2s3 -2 3 -2\"/><path d=\"M16 2s-2 1.14 -2 3s2 3 2 3s2 -1.577 2 -3c0 -1.86 -2 -3 -2 -3\"/>",
   "food carrot vegetable veggie food healthy vegan rabbit orange"
  ]
 },
 "Play and making": {
  "music": [
   "<path d=\"M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0\"/><path d=\"M13 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0\"/><path d=\"M9 17v-13h10v13\"/><path d=\"M9 8h10\"/>",
   "media song audio sound note melody track mp3 playlist"
  ],
  "piano": [
   "<path d=\"M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10\"/><path d=\"M9 19v-6\"/><path d=\"M8 5v8h2v-8\"/><path d=\"M15 19v-6\"/><path d=\"M14 5v8h2v-8\"/>",
   "games keyboard music instrument keys musician play synthesizer"
  ],
  "guitar-pick": [
   "<path d=\"M16 18.5c2 -2.5 4 -6.5 4 -10.5c0 -2.946 -2.084 -4.157 -4.204 -4.654c-.864 -.23 -2.13 -.346 -3.796 -.346c-1.667 0 -2.932 .115 -3.796 .346c-2.12 .497 -4.204 1.708 -4.204 4.654c0 3.312 2 8 4 10.5c.297 .37 .618 .731 .963 1.081l.354 .347a3.9 3.9 0 0 0 5.364 0a14.05 14.05 0 0 0 1.319 -1.428\"/>",
   "design guitar-pick plectrum guitar music instrument rock band pick"
  ],
  "vinyl": [
   "<path d=\"M16 3.937a9 9 0 1 0 5 8.063\"/><path d=\"M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M19 4a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M20 4l-3.5 10l-2.5 2\"/>",
   "devices vinyl record lp music disc turntable dj album"
  ],
  "microphone": [
   "<path d=\"M9 5a3 3 0 0 1 3 -3a3 3 0 0 1 3 3v5a3 3 0 0 1 -3 3a3 3 0 0 1 -3 -3l0 -5\"/><path d=\"M5 10a7 7 0 0 0 14 0\"/><path d=\"M8 21l8 0\"/><path d=\"M12 17l0 4\"/>",
   "media mic record voice audio sound speak podcast recording"
  ],
  "headphones": [
   "<path d=\"M4 15a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2l0 -3\"/><path d=\"M15 15a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2l0 -3\"/><path d=\"M4 15v-3a8 8 0 0 1 16 0v3\"/>",
   "media headphones headset earphones audio music sound listen podcast"
  ],
  "movie": [
   "<path d=\"M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12\"/><path d=\"M8 4l0 16\"/><path d=\"M16 4l0 16\"/><path d=\"M4 8l4 0\"/><path d=\"M4 16l4 0\"/><path d=\"M4 12l16 0\"/><path d=\"M16 8l4 0\"/><path d=\"M16 16l4 0\"/>",
   "media film video cinema movies clapperboard filmstrip theater media"
  ],
  "device-tv": [
   "<path d=\"M3 9a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -9\"/><path d=\"M16 3l-4 4l-4 -4\"/>",
   "devices tv television smart-tv screen display monitor video movie"
  ],
  "camera": [
   "<path d=\"M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2\"/><path d=\"M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0\"/>",
   "media camera photo photography picture video lens image snapshot"
  ],
  "photo": [
   "<path d=\"M15 8h.01\"/><path d=\"M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12\"/><path d=\"M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5\"/><path d=\"M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3\"/>",
   "media image picture gallery img photography media thumbnail landscape"
  ],
  "palette": [
   "<path d=\"M12 21a9 9 0 0 1 0 -18c4.97 0 9 3.582 9 8c0 1.06 -.474 2.078 -1.318 2.828c-.844 .75 -1.989 1.172 -3.182 1.172h-2.5a2 2 0 0 0 -1 3.75a1.3 1.3 0 0 1 -1 2.25\"/><path d=\"M7.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M11.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M15.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/>",
   "design color colour palette-colors paint art painter theme swatch"
  ],
  "brush": [
   "<path d=\"M3 21v-4a4 4 0 1 1 4 4h-4\"/><path d=\"M21 3a16 16 0 0 0 -12.8 10.2\"/><path d=\"M21 3a16 16 0 0 1 -10.2 12.8\"/><path d=\"M10.6 9a9 9 0 0 1 4.4 4.4\"/>",
   "design brush paintbrush paint art draw painting theme style"
  ],
  "scissors": [
   "<path d=\"M3 7a3 3 0 1 0 6 0a3 3 0 1 0 -6 0\"/><path d=\"M3 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0\"/><path d=\"M8.6 8.6l10.4 10.4\"/><path d=\"M8.6 15.4l10.4 -10.4\"/>",
   "design cut clipboard cutting crop trim tool scissors"
  ],
  "needle-thread": [
   "<path d=\"M3 21c-.667 -.667 3.262 -6.236 11.785 -16.709a3.5 3.5 0 1 1 5.078 4.791c-10.575 8.612 -16.196 12.585 -16.863 11.918\"/><path d=\"M17.5 6.5l-1 1\"/><path d=\"M17 7c-2.333 -2.667 -3.5 -4 -5 -4s-2 1 -2 2c0 4 8.161 8.406 6 11c-1.056 1.268 -3.363 1.285 -5.75 .808\"/><path d=\"M5.739 15.425c-1.393 -.565 -3.739 -1.925 -3.739 -3.425\"/><path d=\"M19.5 9.5l1.5 1.5\"/>",
   "design sewing thread tailor craft stitch sew embroidery haberdashery"
  ],
  "puzzle": [
   "<path d=\"M4 7h3a1 1 0 0 0 1 -1v-1a2 2 0 0 1 4 0v1a1 1 0 0 0 1 1h3a1 1 0 0 1 1 1v3a1 1 0 0 0 1 1h1a2 2 0 0 1 0 4h-1a1 1 0 0 0 -1 1v3a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-1a2 2 0 0 0 -4 0v1a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1h1a2 2 0 0 0 0 -4h-1a1 1 0 0 1 -1 -1v-3a1 1 0 0 1 1 -1\"/>",
   "games jigsaw extension plugin add-on addon piece solution game"
  ],
  "dice-5": [
   "<path d=\"M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14\"/><path d=\"M8 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0\" fill=\"currentColor\"/><path d=\"M15 8.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0\" fill=\"currentColor\"/><path d=\"M15 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0\" fill=\"currentColor\"/><path d=\"M8 15.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0\" fill=\"currentColor\"/><path d=\"M11.5 12a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0\" fill=\"currentColor\"/>",
   "games dice die five number-5 game board-game random roll"
  ],
  "chess": [
   "<path d=\"M12 3a3 3 0 0 1 3 3c0 1.113 -.6 2.482 -1.5 3l1.5 7h-6l1.5 -7c-.9 -.518 -1.5 -1.887 -1.5 -3a3 3 0 0 1 3 -3\"/><path d=\"M8 9h8\"/><path d=\"M6.684 16.772a1 1 0 0 0 -.684 .949v1.279a1 1 0 0 0 1 1h10a1 1 0 0 0 1 -1v-1.28a1 1 0 0 0 -.684 -.948l-2.316 -.772h-6l-2.316 .772\"/>",
   "sport chess-pawn pawn board-game game strategy piece chessboard checkmate"
  ],
  "device-gamepad-2": [
   "<path d=\"M12 5h3.5a5 5 0 0 1 0 10h-5.5l-4.015 4.227a2.3 2.3 0 0 1 -3.923 -2.035l1.634 -8.173a5 5 0 0 1 4.904 -4.019h3.4\"/><path d=\"M14 15l4.07 4.284a2.3 2.3 0 0 0 3.925 -2.023l-1.6 -8.232\"/><path d=\"M8 9v2\"/><path d=\"M7 10h2\"/><path d=\"M14 10h2\"/>",
   "devices gamepad controller game-controller gaming joystick joypad console play"
  ],
  "ball-football": [
   "<path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/><path d=\"M12 7l4.76 3.45l-1.76 5.55h-6l-1.76 -5.55l4.76 -3.45\"/><path d=\"M12 7v-4m3 13l2.5 3m-.74 -8.55l3.74 -1.45m-11.44 7.05l-2.56 2.95m.74 -8.55l-3.74 -1.45\"/>",
   "sport soccer fifa sport game sports team-sport play match"
  ],
  "swimming": [
   "<path d=\"M14 8a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M6 11l4 -2l3.5 3l-1.5 2\"/><path d=\"M3 16.75a2.4 2.4 0 0 0 1 .25a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 1 -.25\"/>",
   "sport swim swimmer pool water sport summer athlete olympics"
  ],
  "run": [
   "<path d=\"M11.007 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M4 17l5 1l.75 -1.5\"/><path d=\"M15 21v-4l-4 -3l1 -6\"/><path d=\"M7 12v-3l5 -1l3 3l3 1\"/>",
   "sport running runner jog sprint exercise fitness sport walk"
  ],
  "barbell": [
   "<path d=\"M2 12h1\"/><path d=\"M6 8h-2a1 1 0 0 0 -1 1v6a1 1 0 0 0 1 1h2\"/><path d=\"M6 7v10a1 1 0 0 0 1 1h1a1 1 0 0 0 1 -1v-10a1 1 0 0 0 -1 -1h-1a1 1 0 0 0 -1 1\"/><path d=\"M9 12h6\"/><path d=\"M15 7v10a1 1 0 0 0 1 1h1a1 1 0 0 0 1 -1v-10a1 1 0 0 0 -1 -1h-1a1 1 0 0 0 -1 1\"/><path d=\"M18 8h2a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-2\"/><path d=\"M22 12h-1\"/>",
   "sport dumbbell weights gym fitness workout exercise weightlifting training"
  ],
  "trophy": [
   "<path d=\"M8 21l8 0\"/><path d=\"M12 17l0 4\"/><path d=\"M7 4l10 0\"/><path d=\"M17 4v8a5 5 0 0 1 -10 0v-8\"/><path d=\"M3 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M17 9a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/>",
   "sport trophy award winner prize cup achievement champion success"
  ]
 },
 "Life and people": {
  "user": [
   "<path d=\"M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0\"/><path d=\"M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2\"/>",
   "system person account profile avatar member people human login"
  ],
  "users": [
   "<path d=\"M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0\"/><path d=\"M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/><path d=\"M21 21v-2a4 4 0 0 0 -3 -3.85\"/>",
   "system people group team persons accounts members community user"
  ],
  "baby-carriage": [
   "<path d=\"M6 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M16 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M2 5h2.5l1.632 4.897a6 6 0 0 0 5.693 4.103h2.675a5.5 5.5 0 0 0 0 -11h-.5v6\"/><path d=\"M6 9h14\"/><path d=\"M9 17l1 -3\"/><path d=\"M16 14l1 3\"/>",
   "health stroller pram buggy infant child pushchair newborn child-care"
  ],
  "heart": [
   "<path d=\"M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572\"/>",
   "shapes heart love like favorite favourite wishlist valentine emotion"
  ],
  "star": [
   "<path d=\"M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873l-6.158 -3.245\"/>",
   "system favorite rating rate review bookmark like featured favourite"
  ],
  "gift": [
   "<path d=\"M3 9a1 1 0 0 1 1 -1h16a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-16a1 1 0 0 1 -1 -1l0 -2\"/><path d=\"M12 8l0 13\"/><path d=\"M19 12v7a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-7\"/><path d=\"M7.5 8a2.5 2.5 0 0 1 0 -5a4.8 8 0 0 1 4.5 5a4.8 8 0 0 1 4.5 -5a2.5 2.5 0 0 1 0 5\"/>",
   "e-commerce gift present gift-box birthday surprise reward bonus christmas"
  ],
  "stethoscope": [
   "<path d=\"M6 4h-1a2 2 0 0 0 -2 2v3.5a5.5 5.5 0 0 0 11 0v-3.5a2 2 0 0 0 -2 -2h-1\"/><path d=\"M8 15a6 6 0 1 0 12 0v-3\"/><path d=\"M11 3v2\"/><path d=\"M6 3v2\"/><path d=\"M18 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/>",
   "health doctor medical physician health checkup examination hospital healthcare"
  ],
  "pill": [
   "<path d=\"M4.5 12.5l8 -8a4.94 4.94 0 0 1 7 7l-8 8a4.94 4.94 0 0 1 -7 -7\"/><path d=\"M8.5 8.5l7 7\"/>",
   "health medicine capsule drug pharmacy medication tablet vitamin health"
  ],
  "vaccine": [
   "<path d=\"M17 3l4 4\"/><path d=\"M19 5l-4.5 4.5\"/><path d=\"M11.5 6.5l6 6\"/><path d=\"M16.5 11.5l-6.5 6.5h-4v-4l6.5 -6.5\"/><path d=\"M7.5 12.5l1.5 1.5\"/><path d=\"M10.5 9.5l1.5 1.5\"/><path d=\"M3 21l3 -3\"/>",
   "health vaccine syringe injection needle shot vaccination medical medicine"
  ],
  "hand-stop": [
   "<path d=\"M8 13v-7.5a1.5 1.5 0 0 1 3 0v6.5\"/><path d=\"M11 5.5v-2a1.5 1.5 0 1 1 3 0v8.5\"/><path d=\"M14 5.5a1.5 1.5 0 0 1 3 0v6.5\"/><path d=\"M17 7.5a1.5 1.5 0 0 1 3 0v8.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7a69.74 69.74 0 0 1 -.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47\"/>",
   "gestures stop hand palm halt block raise-hand wait gesture"
  ],
  "shopping-cart": [
   "<path d=\"M4 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M15 19a2 2 0 1 0 4 0a2 2 0 1 0 -4 0\"/><path d=\"M17 17h-11v-14h-2\"/><path d=\"M6 5l14 1l-1 7h-13\"/>",
   "e-commerce cart basket trolley shop store checkout ecommerce buy"
  ],
  "shopping-bag": [
   "<path d=\"M6.331 8h11.339a2 2 0 0 1 1.977 2.304l-1.255 8.152a3 3 0 0 1 -2.966 2.544h-6.852a3 3 0 0 1 -2.965 -2.544l-1.255 -8.152a2 2 0 0 1 1.977 -2.304\"/><path d=\"M9 11v-5a3 3 0 0 1 6 0v5\"/>",
   "e-commerce bag shop store purchase buy ecommerce retail checkout"
  ],
  "coin": [
   "<path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/><path d=\"M14.8 9a2 2 0 0 0 -1.8 -1h-2a2 2 0 1 0 0 4h2a2 2 0 1 1 0 4h-2a2 2 0 0 1 -1.8 -1\"/><path d=\"M12 7v10\"/>",
   "e-commerce coin dollar money cash currency payment finance price"
  ],
  "wallet": [
   "<path d=\"M17 8v-3a1 1 0 0 0 -1 -1h-10a2 2 0 0 0 0 4h12a1 1 0 0 1 1 1v3m0 4v3a1 1 0 0 1 -1 1h-12a2 2 0 0 1 -2 -2v-12\"/><path d=\"M20 12v4h-4a2 2 0 0 1 0 -4h4\"/>",
   "e-commerce wallet money payment purse finance cash billfold bricks"
  ],
  "receipt": [
   "<path d=\"M5 21v-16a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v16l-3 -2l-2 2l-2 -2l-2 2l-2 -2l-3 2m4 -14h6m-6 4h6m-2 4h2\"/>",
   "document bill invoice payment purchase transaction money shopping paper"
  ],
  "shirt": [
   "<path d=\"M15 4l6 2v5h-3v8a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1v-8h-3v-5l6 -2a3 3 0 0 0 6 0\"/>",
   "e-commerce t-shirt tshirt clothes clothing apparel fashion shop wear"
  ],
  "news": [
   "<path d=\"M16 6h3a1 1 0 0 1 1 1v11a2 2 0 0 1 -4 0v-13a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1v12a3 3 0 0 0 3 3h11\"/><path d=\"M8 8l4 0\"/><path d=\"M8 12l4 0\"/><path d=\"M8 16l4 0\"/>",
   "document newspaper article press journal headline blog magazine feed"
  ],
  "message": [
   "<path d=\"M8 9h8\"/><path d=\"M8 13h6\"/><path d=\"M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-5l-5 3v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12\"/>",
   "communication chat comment speech-bubble conversation sms text-message reply communication"
  ],
  "phone": [
   "<path d=\"M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2\"/>",
   "devices call telephone contact dial mobile handset ring support"
  ],
  "calendar": [
   "<path d=\"M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12\"/><path d=\"M16 3v4\"/><path d=\"M8 3v4\"/><path d=\"M4 11h16\"/>",
   "system calendar date schedule event day month planner agenda"
  ],
  "clock": [
   "<path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0\"/><path d=\"M12 7v5l3 3\"/>",
   "system time watch hour schedule timer clock-face history pending"
  ],
  "bell": [
   "<path d=\"M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6\"/><path d=\"M9 17v1a3 3 0 0 0 6 0v-1\"/>",
   "system notification alert reminder notify alarm notifications ring inbox"
  ],
  "bookmark": [
   "<path d=\"M18 7v14l-6 -4l-6 4v-14a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4\"/>",
   "document save saved favorite read-later tag marker bookmarks ribbon"
  ],
  "tag": [
   "<path d=\"M6.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M3 6v5.172a2 2 0 0 0 .586 1.414l7.71 7.71a2.41 2.41 0 0 0 3.408 0l5.592 -5.592a2.41 2.41 0 0 0 0 -3.408l-7.71 -7.71a2 2 0 0 0 -1.414 -.586h-5.172a3 3 0 0 0 -3 3\"/>",
   "e-commerce label price-tag price sale discount shopping category tagging"
  ]
 }
};

/** Drawings for Sennit's own cards and buttons. Nobody chooses them for a Space. */
const OWN = {
 "layout-columns": ["<path d=\"M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12\"/><path d=\"M12 4l0 16\"/>"],
 "layout-rows": ["<path d=\"M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12\"/><path d=\"M4 12h16\"/>"],
 "maximize": ["<path d=\"M4 9v-3a2 2 0 0 1 2 -2h3\"/><path d=\"M15 4h3a2 2 0 0 1 2 2v3\"/><path d=\"M20 15v3a2 2 0 0 1 -2 2h-3\"/><path d=\"M9 20h-3a2 2 0 0 1 -2 -2v-3\"/>"],
 "grip": ["<path d=\"M6 9h.01\" stroke-width=\"2.5\"/><path d=\"M12 9h.01\" stroke-width=\"2.5\"/><path d=\"M18 9h.01\" stroke-width=\"2.5\"/><path d=\"M6 15h.01\" stroke-width=\"2.5\"/><path d=\"M12 15h.01\" stroke-width=\"2.5\"/><path d=\"M18 15h.01\" stroke-width=\"2.5\"/>"],
 "x": ["<path d=\"M18 6l-12 12\"/><path d=\"M6 6l12 12\"/>"],
 "adjustments": ["<path d=\"M4 10a2 2 0 1 0 4 0a2 2 0 0 0 -4 0\"/><path d=\"M6 4v4\"/><path d=\"M6 12v8\"/><path d=\"M10 16a2 2 0 1 0 4 0a2 2 0 0 0 -4 0\"/><path d=\"M12 4v10\"/><path d=\"M12 18v2\"/><path d=\"M16 7a2 2 0 1 0 4 0a2 2 0 0 0 -4 0\"/><path d=\"M18 4v1\"/><path d=\"M18 9v11\"/>"],
 "calendar-time": ["<path d=\"M11.795 21h-6.795a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v4\"/><path d=\"M14 18a4 4 0 1 0 8 0a4 4 0 1 0 -8 0\"/><path d=\"M15 3v4\"/><path d=\"M7 3v4\"/><path d=\"M3 11h16\"/><path d=\"M18 16.496v1.504l1 1\"/>"],
 "repeat": ["<path d=\"M4 12v-3a3 3 0 0 1 3 -3h13m-3 -3l3 3l-3 3\"/><path d=\"M20 12v3a3 3 0 0 1 -3 3h-13m3 3l-3 -3l3 -3\"/>"],
 "alert-triangle": ["<path d=\"M12 9v4\"/><path d=\"M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0\"/><path d=\"M12 16h.01\"/>"],
 "chevron-down": ["<path d=\"M6 9l6 6l6 -6\"/>"],
 "chevron-left": ["<path d=\"M15 6l-6 6l6 6\"/>"],
 "chevron-right": ["<path d=\"M9 6l6 6l-6 6\"/>"],
 "check": ["<path d=\"M5 12l5 5l10 -10\"/>"],
 "checks": ["<path d=\"M7 12l5 5l10 -10\"/><path d=\"M2 12l5 5m5 -5l5 -5\"/>"],
 "history": ["<path d=\"M12 7v5l3 3\"/><path d=\"M13 20.94a9 9 0 1 0 -4.087 -.49\"/><path d=\"M4 21h5v-5\"/>"],
 "grip-vertical": ["<path d=\"M8 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M8 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M8 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M14 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M14 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M14 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/>"],
 "hourglass": ["<path d=\"M6.5 7h11\"/><path d=\"M6.5 17h11\"/><path d=\"M6 20v-2a6 6 0 1 1 12 0v2a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1\"/><path d=\"M6 4v2a6 6 0 1 0 12 0v-2a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1\"/>"],
 "layout-grid": ["<path d=\"M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4\"/><path d=\"M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4\"/><path d=\"M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4\"/><path d=\"M14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4\"/>"],
 "layout-sidebar": ["<path d=\"M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12\"/><path d=\"M9 4l0 16\"/>"],
 "layout-bottombar": ["<path d=\"M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12\"/><path d=\"M4 15l16 0\"/>"],
 "layout-navbar": ["<path d=\"M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12\"/><path d=\"M4 9l16 0\"/>"],
 "layout-sidebar-right": ["<path d=\"M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12\"/><path d=\"M15 4l0 16\"/>"],
 "link": ["<path d=\"M9 15l6 -6\"/><path d=\"M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464\"/><path d=\"M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463\"/>"],
 "dots": ["<path d=\"M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/><path d=\"M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0\"/>"],
 "keyboard": ["<path d=\"M2 8a2 2 0 0 1 2 -2h16a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2l0 -8\"/><path d=\"M6 10l0 .01\"/><path d=\"M10 10l0 .01\"/><path d=\"M14 10l0 .01\"/><path d=\"M18 10l0 .01\"/><path d=\"M6 14l0 .01\"/><path d=\"M18 14l0 .01\"/><path d=\"M10 14l4 .01\"/>"],
 "download": ["<path d=\"M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2\"/><path d=\"M7 11l5 5l5 -5\"/><path d=\"M12 4l0 12\"/>"],
 "refresh": ["<path d=\"M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4\"/><path d=\"M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4\"/>"],
 "minus": ["<path d=\"M5 12l14 0\"/>"],
 "pick-up": ["<path d=\"M6 8.1v3.15l12 7.95\"/><path d=\"M3 5.1a3 3 0 1 0 6 0a3 3 0 1 0 -6 0\"/><path d=\"M15.6 20.4a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0\"/>"], // Sennit's own mark (docs/identity.md)
 "plus": ["<path d=\"M12 5l0 14\"/><path d=\"M5 12l14 0\"/>"],
 "contrast": ["<path d=\"M12 17a5 5 0 0 0 0 -10v10\"/><path d=\"M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0\"/>"],
 "list-check": ["<path d=\"M3.5 5.5l1.5 1.5l2.5 -2.5\"/><path d=\"M3.5 11.5l1.5 1.5l2.5 -2.5\"/><path d=\"M3.5 17.5l1.5 1.5l2.5 -2.5\"/><path d=\"M11 6l9 0\"/><path d=\"M11 12l9 0\"/><path d=\"M11 18l9 0\"/>"],
};

export const ICONS = Object.assign({}, OWN, ...Object.values(ICON_GROUPS));
