// Cancelling the evening (voiding every drink) needs this phrase typed in, checked in the browser and on the server.
export const RESET_WORD = "Стас Мудровський";

// Forgiving about letter case and extra spaces; strict about the words themselves.
const norm = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim().toLocaleLowerCase("uk");
export const isResetWord = (s: unknown) => typeof s === "string" && norm(s) === norm(RESET_WORD);
