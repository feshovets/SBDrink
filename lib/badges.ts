// The single fun title shown on each leaderboard card. Edit the texts and thresholds here.
//
// Every title goes to AT MOST ONE person, and every person gets at most one title.
// Titles are handed out in the order of the list in assignBadges(): for each title the best-fitting
// person who has no title yet gets it. Drink rules match the default drink ids (beer, jager, gin, nalyvka).
// "Window" numbers look at the last windowHours only, so a 4-day event doesn't leave everyone "past the limit" by Friday.
export const BADGES = {
  leader: "Улюбленець Миколая", // 1st place overall (gold)
  drive: "Пора за кермо", // the most drunk right now, past driveUnits (also replaces the leader's title)
  politics: "Пора говорити про політику", // next most drunk right now, past politicsUnits
  horse: "Кінське здоровлє", // the most drinks overall, past horseDrinks
  stopWord: "Стоп слово", // had a few, then went quiet for a long while
  fast: "Блискавка Маквін", // several drinks in a short time
  moreAgain: "Можна ше", // the person who logged the latest drink
  beerPour: "Пивтора", // 1.5 L of beer within the window
  noTonic: "Блять, а де тонік?", // lots of gin
  jagerMaster: "Єгер мейстер", // lots of Jäger
  noChaser: "Без запівона", // only strong drinks, no chaser
  threeFifty: "3 по 50", // three 50 ml pours within the window
  respect: "Респект", // tried the most different drinks
  yarik: "Ярік блять", // last place among those who drank (placeholder rule, reassign freely)
  beerBrewer: "Артем Пивоваров", // the biggest beer drinker
  beerLover: "Пиволюб", // beer is their favourite
  jagerApprentice: "Єгер апрентіс", // Jäger is their favourite, still learning
  genie: "Алладін", // gin is their favourite (джин = the genie)
  nalyvaiko: "Северин Наливайко", // наливка is their favourite
} as const;

export const BADGE_RULES = {
  windowHours: 6, // "right now" = the last this many hours
  driveUnits: 8, // чарки within the window at which it is time to drive
  politicsUnits: 5, // чарки within the window at which politics starts
  horseDrinks: 20, // drinks over the whole event
  stopWordQuietMin: 240, // no drink for this long...
  stopWordMinDrinks: 3, // ...after at least this many
  fastCount: 2, // this many drinks...
  fastWindowMin: 30, // ...within this many minutes
  moreWithinMin: 10, // the latest drinker only counts if it was this recent
  beerPourMl: 1500,
  ginTonicCount: 4,
  jagerMasterCount: 4,
  noChaserCount: 4, // strong drinks only (>= strongAbv), no beer/wine
  strongAbv: 25,
  threeFiftyCount: 3,
  respectKinds: 5, // different drinks tried
  topBeerMinCount: 2,
  minActiveForYarik: 3,
} as const;

export type BadgeInput = {
  units: number; // overall score
  rank: number; // 1 = best (ties share a rank)
  windowUnits: number; // score within the window
  windowBeerMl: number;
  windowFifties: number; // 50 ml pours within the window
  drinks: number; // alcoholic drinks in total
  counts: Record<string, number>; // per drink kind
  kindsTried: number;
  favourite: string | null;
  recent: number; // drinks inside the fast window
  strongOnly: boolean;
  quietMin: number; // minutes since their last drink (0 if unknown)
  isLatest: boolean; // logged the most recent drink on the board, recently enough
};

// `inputs` must be sorted best-first (by overall score): earlier people win ties.
export function assignBadges(inputs: BadgeInput[]): (string | null)[] {
  const R = BADGE_RULES;
  const out: (string | null)[] = inputs.map(() => null);
  const used = new Set<string>();

  const give = (
    label: string,
    ok: (p: BadgeInput) => boolean,
    score: (p: BadgeInput, idx: number) => number = () => 0,
  ) => {
    if (used.has(label)) return;
    let best = -1;
    let bestScore = -Infinity;
    inputs.forEach((p, idx) => {
      if (out[idx] !== null || p.units <= 0 || !ok(p)) return;
      const sc = score(p, idx);
      if (sc > bestScore) {
        best = idx;
        bestScore = sc;
      }
    });
    if (best >= 0) {
      out[best] = label;
      used.add(label);
    }
  };

  // The leader always gets a title; it flips to "drive" if they are also past the limit right now.
  const leaderIdx = inputs.findIndex((p) => p.units > 0 && p.rank === 1);
  if (leaderIdx >= 0) {
    const label = inputs[leaderIdx].windowUnits >= R.driveUnits ? BADGES.drive : BADGES.leader;
    out[leaderIdx] = label;
    used.add(label);
  }

  give(BADGES.drive, (p) => p.windowUnits >= R.driveUnits, (p) => p.windowUnits);
  give(BADGES.politics, (p) => p.windowUnits >= R.politicsUnits, (p) => p.windowUnits);
  give(BADGES.horse, (p) => p.drinks >= R.horseDrinks, (p) => p.drinks);
  give(BADGES.stopWord, (p) => p.drinks >= R.stopWordMinDrinks && p.quietMin >= R.stopWordQuietMin, (p) => p.quietMin);
  give(BADGES.fast, (p) => p.recent >= R.fastCount, (p) => p.recent);
  give(BADGES.moreAgain, (p) => p.isLatest);
  give(BADGES.beerPour, (p) => p.windowBeerMl >= R.beerPourMl, (p) => p.windowBeerMl);
  give(BADGES.noTonic, (p) => (p.counts.gin ?? 0) >= R.ginTonicCount, (p) => p.counts.gin ?? 0);
  give(BADGES.jagerMaster, (p) => (p.counts.jager ?? 0) >= R.jagerMasterCount, (p) => p.counts.jager ?? 0);
  give(BADGES.noChaser, (p) => p.strongOnly, (p) => p.drinks);
  give(BADGES.threeFifty, (p) => p.windowFifties >= R.threeFiftyCount, (p) => p.windowFifties);
  give(BADGES.respect, (p) => p.kindsTried >= R.respectKinds, (p) => p.kindsTried);

  // Last place among the people who drank (the lowest-ranked of any tie).
  const active = inputs.filter((p) => p.units > 0);
  if (active.length >= R.minActiveForYarik) {
    const lowest = Math.min(...active.map((p) => p.units));
    give(BADGES.yarik, (p) => p.units === lowest, (_p, idx) => idx);
  }

  give(
    BADGES.beerBrewer,
    (p) => p.favourite === "beer" && (p.counts.beer ?? 0) >= R.topBeerMinCount,
    (p) => p.counts.beer ?? 0,
  );
  give(BADGES.beerLover, (p) => p.favourite === "beer", (p) => p.counts.beer ?? 0);
  give(BADGES.jagerApprentice, (p) => p.favourite === "jager", (p) => p.counts.jager ?? 0);
  give(BADGES.genie, (p) => p.favourite === "gin", (p) => p.counts.gin ?? 0);
  give(BADGES.nalyvaiko, (p) => p.favourite === "nalyvka", (p) => p.counts.nalyvka ?? 0);

  return out;
}
