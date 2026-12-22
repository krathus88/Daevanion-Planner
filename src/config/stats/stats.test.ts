import { describe, expect, it } from "vitest"
import { BOARD_STAT_NAMES, BOARD_STAT_TOOLTIPS, type BoardStat } from "./stats"

describe("BOARD_STAT_TOOLTIPS", () => {
    it("names the HP and MP stats as the game does, on every board", () => {
        for (const stat of [
            "max-hp",
            "ariel-max-hp",
            "azphel-max-hp",
        ] as const) {
            expect(BOARD_STAT_NAMES[stat]).toBe("Max HP")
            expect(BOARD_STAT_TOOLTIPS[stat]).toBe("HP +100")
        }

        for (const stat of [
            "max-mp",
            "ariel-max-mp",
            "azphel-max-mp",
        ] as const) {
            expect(BOARD_STAT_NAMES[stat]).toBe("Max MP")
            expect(BOARD_STAT_TOOLTIPS[stat]).toBe("MP +50")
        }
    })

    it("marks every percent stat's name with a %, and only those", () => {
        for (const stat of Object.keys(BOARD_STAT_NAMES) as BoardStat[]) {
            expect(BOARD_STAT_NAMES[stat].endsWith(" %"), stat).toBe(
                BOARD_STAT_TOOLTIPS[stat].endsWith("%"),
            )
        }

        expect(BOARD_STAT_NAMES["status-effect-chance"]).toBe(
            "Status Effect Chance %",
        )
        expect(BOARD_STAT_NAMES["marchutan-max-hp-boost"]).toBe("HP Increase %")
    })

    it("gives Azphel's nodes the game's amounts", () => {
        expect(BOARD_STAT_TOOLTIPS["pvp-damage-boost"]).toBe(
            "PvP Damage Boost +2.5%",
        )
        expect(BOARD_STAT_TOOLTIPS["pvp-attack-defense"]).toBe(
            "PvP Attack +5\nPvP Defense +50",
        )
        expect(BOARD_STAT_TOOLTIPS["pvp-accuracy-evasion"]).toBe(
            "PvP Accuracy +10\nPvP Evasion +10",
        )
        expect(BOARD_STAT_TOOLTIPS["status-effect-chance"]).toBe(
            "Status Effect Chance +1%",
        )
    })

    it("gives Marchutan's nodes the game's amounts", () => {
        expect(BOARD_STAT_TOOLTIPS["marchutan-critical-hit"]).toBe(
            "Critical Hit +5",
        )
        expect(BOARD_STAT_TOOLTIPS["marchutan-max-hp-boost"]).toBe(
            "HP Increase +1%",
        )
        expect(BOARD_STAT_TOOLTIPS["restoration-penetration"]).toBe(
            "Restoration Penetration +1%",
        )
        expect(BOARD_STAT_TOOLTIPS["marchutan-block-critical-hit"]).toBe(
            "Block +5\nCritical Hit +5",
        )
    })
})
