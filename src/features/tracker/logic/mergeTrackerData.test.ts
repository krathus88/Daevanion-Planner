import { describe, expect, it } from "vitest"
import { STARTER_IDS } from "./presetTasks"
import { mergeTrackerData } from "./mergeTrackerData"

const aria = { id: "a", name: "Aria", classId: "cleric", server: "siel" }
const bran = { id: "b", name: "Bran", classId: "templar", server: "zikel" }
const task = { id: "t", name: "Task", reset: "daily", cap: 5, shared: false }

describe("mergeTrackerData", () => {
    it("keeps characters from both sides, the newer side's copy first", () => {
        const merged = mergeTrackerData(
            { characters: [{ ...aria, name: "Aria 2" }] },
            { characters: [bran, aria] },
        )

        expect(merged.characters).toEqual([{ ...aria, name: "Aria 2" }, bran])
    })

    it("uses whichever side has its own task list", () => {
        expect(
            mergeTrackerData(
                { tasks: null, presets: STARTER_IDS },
                { tasks: [task], presets: STARTER_IDS },
            ).tasks,
        ).toEqual([task])
        expect(
            mergeTrackerData(
                { tasks: null, presets: STARTER_IDS },
                { tasks: null, presets: STARTER_IDS },
            ).tasks,
        ).toBe(null)
    })

    it("merges two task lists by id", () => {
        const other = { ...task, id: "u", name: "Other" }
        const merged = mergeTrackerData(
            { tasks: [{ ...task, cap: 3 }], presets: STARTER_IDS },
            { tasks: [task, other], presets: STARTER_IDS },
        )

        expect(merged.tasks).toEqual([{ ...task, cap: 3 }, other])
    })

    it("keeps the later period, then the higher count", () => {
        const merged = mergeTrackerData(
            {
                counts: {
                    a: {
                        later: { period: 2, count: 1 },
                        higher: { period: 2, count: 1 },
                    },
                },
            },
            {
                counts: {
                    a: {
                        later: { period: 3, count: 0 },
                        higher: { period: 2, count: 4 },
                    },
                    b: { t: { period: 1, count: 1 } },
                },
            },
        )

        expect(merged.counts).toEqual({
            a: {
                later: { period: 3, count: 0 },
                higher: { period: 2, count: 4 },
            },
            b: { t: { period: 1, count: 1 } },
        })
    })

    it("keeps the later entries, or the newer side's in the same period", () => {
        const merged = mergeTrackerData(
            {
                entries: {
                    s: {
                        later: { period: 2, base: 5, bonus: 0 },
                        same: { period: 3, base: 1, bonus: 0 },
                    },
                },
            },
            {
                entries: {
                    s: {
                        later: { period: 4, base: 9, bonus: 2 },
                        same: { period: 3, base: 8, bonus: 0 },
                    },
                },
            },
        )

        expect(merged.entries).toEqual({
            s: {
                later: { period: 4, base: 9, bonus: 2 },
                same: { period: 3, base: 1, bonus: 0 },
            },
        })
    })

    it("takes minimized cards from the newer side", () => {
        expect(
            mergeTrackerData({ minimized: ["a"] }, { minimized: ["b"] })
                .minimized,
        ).toEqual(["a"])
    })

    it("takes open One-off boxes from the newer side", () => {
        expect(
            mergeTrackerData({ goalsOpen: ["a"] }, { goalsOpen: ["b"] })
                .goalsOpen,
        ).toEqual(["a"])
    })

    it("takes ignore choices on shared characters from the newer side", () => {
        expect(
            mergeTrackerData(
                { sharedIgnored: { ashe: { a: { x: true } } } },
                { sharedIgnored: { fore: { b: { y: false } } } },
            ).sharedIgnored,
        ).toEqual({ ashe: { a: { x: true } } })
    })

    it("drops what doesn't parse", () => {
        expect(mergeTrackerData("broken", null)).toEqual({
            characters: [],
            tasks: null,
            presets: STARTER_IDS,
            counts: {},
            entries: {},
            minimized: [],
            goalsOpen: [],
            ignored: {},
            sharedIgnored: {},
            energy: {},
            notes: {},
            cubeKeys: {},
            seasonCoins: {},
            arena: {},
            corridorHolds: {},
            corridorsLeft: {},
            pityLeft: {},
            declined: [],
            membership: true,
        })
    })

    it("merges Odyle Energy per character, the later recharge first", () => {
        const merged = mergeTrackerData(
            {
                energy: {
                    a: { period: 5, base: 100, bonus: 0 },
                    b: { period: 5, base: 200, bonus: 0 },
                },
            },
            {
                energy: {
                    a: { period: 6, base: 50, bonus: 0 },
                    b: { period: 5, base: 300, bonus: 0 },
                    c: { period: 1, base: 10, bonus: 0 },
                },
            },
        )

        expect(merged.energy).toEqual({
            a: { period: 6, base: 50, bonus: 0 },
            b: { period: 5, base: 200, bonus: 0 },
            c: { period: 1, base: 10, bonus: 0 },
        })
    })

    it("takes each character's Hidden Cube keys from the newer side", () => {
        const merged = mergeTrackerData(
            { cubeKeys: { a: 34 } },
            { cubeKeys: { a: 35, b: 7 } },
        )

        expect(merged.cubeKeys).toEqual({ a: 34, b: 7 })
    })

    it("takes each character's Season Coins from the newer side", () => {
        const merged = mergeTrackerData(
            { seasonCoins: { a: 1200 } },
            { seasonCoins: { a: 900, b: 50 } },
        )

        expect(merged.seasonCoins).toEqual({ a: 1200, b: 50 })
    })

    it("takes each character's arena record seen last", () => {
        const record = (at: number) => {
            return { seen: { period: 5, at: at, modes: { "2": [17, at] } } }
        }
        const merged = mergeTrackerData(
            { arena: { a: record(1), b: record(9) } },
            { arena: { a: record(5), c: record(3) } },
        )

        expect(merged.arena).toEqual({
            a: record(5),
            b: record(9),
            c: record(3),
        })
    })

    it("keeps arena tasks set by hand on either side in that week", () => {
        const seen = { period: 5, at: 2, modes: { "2": [18, 21] } }
        const merged = mergeTrackerData(
            {
                arena: {
                    a: {
                        seen: seen,
                        fixed: { period: 5, starts: { "arena-wins": 17 } },
                    },
                },
            },
            {
                arena: {
                    a: {
                        seen: seen,
                        fixed: {
                            period: 5,
                            starts: { "arena-wins": 10, "arena-1v1-wins": 0 },
                        },
                    },
                },
            },
        )

        expect(merged.arena.a.fixed).toEqual({
            period: 5,
            starts: { "arena-wins": 17, "arena-1v1-wins": 0 },
        })
    })

    it("keeps characters declined on either side", () => {
        const merged = mergeTrackerData(
            { declined: ["siel:a"] },
            { declined: ["siel:b", "siel:a"] },
        )

        expect(merged.declined).toEqual(["siel:a", "siel:b"])
    })

    it("takes each character's note from the newer side", () => {
        const merged = mergeTrackerData(
            { notes: { a: { short: "New", long: "" } } },
            {
                notes: {
                    a: { short: "Old", long: "Old details" },
                    b: { short: "Bran", long: "" },
                },
            },
        )

        expect(merged.notes).toEqual({
            a: { short: "New", long: "" },
            b: { short: "Bran", long: "" },
        })
    })

    it("takes the membership from the newer side", () => {
        expect(mergeTrackerData({ membership: false }, {}).membership).toBe(
            false,
        )
        expect(mergeTrackerData({}, { membership: false }).membership).toBe(
            true,
        )
    })

    it("keeps the corridor records seen last", () => {
        const older = {
            corridorHolds: {
                siel: { period: 7, at: 2000, artifacts: ["1001"] },
            },
            corridorsLeft: { a: { period: 7, at: 3000, artifacts: [] } },
            pityLeft: { a: { at: 3000, left: 0 } },
        }
        const newer = {
            corridorHolds: { siel: { period: 6, at: 1000, artifacts: [] } },
            corridorsLeft: { a: { period: 7, at: 4000, artifacts: ["1001"] } },
            pityLeft: { a: { at: 2000, left: 3 } },
        }
        const merged = mergeTrackerData(newer, older)

        expect(merged.corridorHolds.siel.artifacts).toEqual(["1001"])
        expect(merged.corridorsLeft.a.at).toBe(4000)
        expect(merged.pityLeft.a).toEqual({ at: 3000, left: 0 })
    })
})
