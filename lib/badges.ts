// The single fun title shown on each leaderboard card (all lowercase). Edit the texts and thresholds here.
//
// Every title goes to AT MOST ONE person, and every person gets at most one title.
// Titles are handed out in the order of the list in assignBadges(): for each title the best-fitting
// person who has no title yet gets it. Drink rules match the default drink ids (beer, jager, gin, nalyvka).
// "Window" numbers look at the last windowHours only, so a 4-day event doesn't leave everyone "past the limit" by Friday.
export const BADGES = {
  leader: "улюбленець миколая", // 1st place overall (gold)
  drive: "пора за кермо", // the most drunk right now, past driveUnits (also replaces the leader's title)
  politics: "пора говорити про політику", // next most drunk right now, past politicsUnits
  horse: "кінське здоровлє", // the most drinks overall, past horseDrinks
  stopWord: "стоп слово", // had a few, then went quiet for a long while
  fast: "блискавка маквін", // several drinks in a short time
  moreAgain: "можна ше", // the person who logged the latest drink
  noTonic: "блять, а де тонік?", // lots of gin
  jagerMaster: "єгер мейстер", // lots of Jäger
  ironMan: "айрон мен", // 10 shots (чарки of spirits) over the whole event
  noChaser: "без запівона", // only strong drinks, no chaser
  threeFifty: "3 по 50", // three 50 ml pours within the window
  yarik: "ярік блять", // last place among those who drank (placeholder rule, reassign freely)
  beerBrewer: "артем пивоваров", // the biggest beer drinker
  beerLover: "пиволюб", // beer is their favourite
  jagerApprentice: "єгер апрентіс", // Jäger is their favourite, still learning
  genie: "алладін", // gin is their favourite (джин = the genie)
} as const;

export const BADGE_RULES = {
  windowHours: 6, // "right now" = the last this many hours
  driveUnits: 10, // чарки within the window at which it is time to drive
  politicsUnits: 7, // чарки within the window at which politics starts
  horseDrinks: 30, // drinks over the whole event
  stopWordQuietMin: 360, // no drink for this long...
  stopWordMinDrinks: 5, // ...after at least this many
  fastCount: 3, // this many drinks...
  fastWindowMin: 30, // ...within this many minutes
  moreWithinMin: 5, // the latest drinker only counts if it was this recent
  ginTonicCount: 6,
  jagerMasterCount: 6,
  ironManShots: 10, // shots (spirit pours) in total
  noChaserCount: 6, // strong drinks only (>= strongAbv), no beer/wine
  strongAbv: 25,
  threeFiftyCount: 3, // the title literally says 3, so this one stays
  topBeerMinCount: 8,
  favouriteMinCount: 3, // a "favourite drink" title needs at least this many of it
  minActiveForYarik: 4,
} as const;

export type BadgeInput = {
  units: number; // overall score
  rank: number; // 1 = best (ties share a rank)
  windowUnits: number; // score within the window
  windowBeerMl: number;
  windowFifties: number; // 50 ml pours within the window
  shots: number; // spirit pours (served in чарки) over the whole event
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
  give(BADGES.noTonic, (p) => (p.counts.gin ?? 0) >= R.ginTonicCount, (p) => p.counts.gin ?? 0);
  give(BADGES.jagerMaster, (p) => (p.counts.jager ?? 0) >= R.jagerMasterCount, (p) => p.counts.jager ?? 0);
  give(BADGES.ironMan, (p) => p.shots >= R.ironManShots, (p) => p.shots);
  give(BADGES.noChaser, (p) => p.strongOnly, (p) => p.drinks);
  give(BADGES.threeFifty, (p) => p.windowFifties >= R.threeFiftyCount, (p) => p.windowFifties);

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
  give(BADGES.beerLover, (p) => p.favourite === "beer" && (p.counts.beer ?? 0) >= R.favouriteMinCount, (p) => p.counts.beer ?? 0);
  give(BADGES.jagerApprentice, (p) => p.favourite === "jager" && (p.counts.jager ?? 0) >= R.favouriteMinCount, (p) => p.counts.jager ?? 0);
  give(BADGES.genie, (p) => p.favourite === "gin" && (p.counts.gin ?? 0) >= R.favouriteMinCount, (p) => p.counts.gin ?? 0);

  return out;
}
