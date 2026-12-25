import { getResetPeriods } from "@tracker/logic/resetPeriods"
import { parseTrackerData } from "@tracker/storage/trackerData"
import { describe, expect, it } from "vitest"
import { applySharedGame } from "./applySharedGame"

const AT = Date.UTC(2026, 11, 25, 12, 30)
const SIEGE_END = Date.UTC(2026, 11, 24, 20, 12, 46)
const ascension = "80000001"

const data = parseTrackerData({
    characters: [
        { id: "a", name: "Aria", classId: "cleric", server: "siel" },
        { id: "b", name: "Bran", classId: "templar", server: "siel" },
    ],
})

const row = (name: string, sections: object) => {
    return {
        v: 1,
        character: { name: name, server: 1301, class: 30 },
        ...sections,
    }
}

describe("applySharedGame", () => {
    it("applies the game rows the owner's site hasn't taken in", () => {
        const next = applySharedGame(data, [
            row("Aria", {
                counters: { [ascension]: [0, 16], "60000001": [345, 410] },
                countersAt: AT,
                items: { "1": { "930100029": 120 }, "15": {} },
                artifacts: { "1001": 2, "1002": 2, "1003": 2 },
                siegeEnd: SIEGE_END,
                artifactsAt: AT,
                pity: 1,
                pityAt: AT,
            }),
        ])

        expect(next.entries["server:siel"]["ascension-trial"]).toEqual({
            period: getResetPeriods(AT).weekly,
            base: 0,
            bonus: 16,
        })
        expect(next.energy.a).toMatchObject({ base: 345, bonus: 410 })
        expect(next.seasonCoins.a).toBe(120)
        expect(next.counts.a["corridors:pity"].count).toBe(2)
    })

    it("applies them in order: the last one sets what a server shares", () => {
        const counters = (left: number) => {
            return { counters: { [ascension]: [left, 0] }, countersAt: AT }
        }
        const next = applySharedGame(data, [
            row("Aria", counters(3)),
            row("Bran", counters(1)),
        ])

        expect(next.entries["server:siel"]["ascension-trial"].base).toBe(1)
    })

    it("counts arena matches from the record the view carries", () => {
        const period = getResetPeriods(AT).weekly
        const start = { period: period, at: AT - 5000, modes: { "1": [5, 5] } }
        const withArena = parseTrackerData({
            ...data,
            arena: { a: { seen: start, base: start } },
        })
        const next = applySharedGame(withArena, [
            row("Aria", { arena: { "1": [7, 6] }, arenaAt: AT }),
        ])

        expect(next.counts.a["arena-1v1-wins"].count).toBe(2)
        expect(next.counts.a["arena-1v1-participation"].count).toBe(3)
    })

    it("leaves the tracker alone without rows it can use", () => {
        expect(applySharedGame(data, undefined)).toBe(data)
        expect(applySharedGame(data, "broken")).toBe(data)
        expect(applySharedGame(data, [])).toBe(data)
        expect(applySharedGame(data, [5, { v: 2 }])).toBe(data)
        // A character the view doesn't show.
        expect(applySharedGame(data, [row("Other", {})])).toBe(data)
    })
})
