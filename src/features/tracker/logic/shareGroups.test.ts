import { describe, expect, it } from "vitest"
import type { TrackerShare } from "@tracker/sharing/trackerShares"
import {
    countShareRequests,
    getReverseShare,
    getShareGroups,
    isDiscordId,
    setCharacterHidden,
    setListed,
} from "./shareGroups"

const share = (
    own: boolean,
    status: TrackerShare["status"],
    other: string,
): TrackerShare => {
    return {
        ownerId: own ? "me" : other,
        viewerId: own ? other : "me",
        status: status,
        hidden: [],
        offered: false,
        requestedAt: 0,
        name: other,
        discordId: null,
        own: own,
    }
}

describe("getShareGroups", () => {
    it("sorts shares by side and answer", () => {
        const request = share(true, "pending", "a")
        const viewer = share(true, "accepted", "b")
        const seeing = share(false, "accepted", "c")
        const sent = share(false, "pending", "d")

        expect(getShareGroups([sent, seeing, viewer, request])).toEqual({
            requests: [request],
            viewers: [viewer],
            seeing: [seeing],
            sent: [sent],
        })
    })
})

describe("countShareRequests", () => {
    it("counts only others' requests waiting for the user", () => {
        expect(
            countShareRequests([
                share(true, "pending", "a"),
                share(true, "pending", "b"),
                share(true, "accepted", "c"),
                share(false, "pending", "d"),
            ]),
        ).toBe(2)
    })
})

describe("getReverseShare", () => {
    it("pairs each direction between the same two people", () => {
        const mine = share(true, "accepted", "a")
        const theirs = share(false, "pending", "a")
        const other = share(false, "accepted", "b")
        const shares = [mine, theirs, other]

        expect(getReverseShare(shares, mine)).toBe(theirs)
        expect(getReverseShare(shares, theirs)).toBe(mine)
        expect(getReverseShare(shares, other)).toBeNull()
    })
})

describe("setCharacterHidden", () => {
    it("hides and shows one character", () => {
        expect(setCharacterHidden([], ["x", "y"], "y", true)).toEqual(["y"])
        expect(setCharacterHidden(["x", "y"], ["x", "y"], "x", false)).toEqual([
            "y",
        ])
    })

    it("drops characters the user no longer has", () => {
        expect(
            setCharacterHidden(["gone", "x"], ["x", "y"], "y", true),
        ).toEqual(["x", "y"])
    })
})

describe("isDiscordId", () => {
    it.each([
        ["200349320254455808", true],
        [" 200349320254455808 ", true],
        ["1459283274324246531", true],
        ["1234", false],
        ["krathus", false],
        ["", false],
    ])("%j is a Discord id: %s", (text, valid) => {
        expect(isDiscordId(text)).toBe(valid)
    })
})

describe("setListed", () => {
    it("adds owners once and takes them out", () => {
        expect(setListed(["a", "b"], ["b", "c"], true)).toEqual(["a", "b", "c"])
        expect(setListed(["a", "b"], ["b"], false)).toEqual(["a"])
    })
})
