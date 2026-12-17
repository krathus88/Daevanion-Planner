import type { ShareRequestResult } from "./trackerShares"

// What the request form says after asking, and whether it went well.
export const SHARE_REQUEST_MESSAGES: Record<
    ShareRequestResult,
    { text: string; ok: boolean }
> = {
    sent: {
        text: "Request sent: their characters show here once they accept.",
        ok: true,
    },
    pending: {
        text: "You asked already: waiting for their answer.",
        ok: true,
    },
    accepted: { text: "You already see their characters.", ok: true },
    unknown: {
        text: "No member with that Discord id has logged in here yet.",
        ok: false,
    },
    self: { text: "That's your own Discord id.", ok: false },
    limit: {
        text: "Too many requests wait for an answer: cancel some first.",
        ok: false,
    },
    error: { text: "Couldn't send the request. Try again.", ok: false },
}
