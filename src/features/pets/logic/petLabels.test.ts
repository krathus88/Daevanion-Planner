import { describe, expect, it } from "vitest"
import { PET_BOSSES } from "@pets/config/petBosses"
import type { Pet } from "@pets/data/petAtlas"
import {
    describePetSpawns,
    getBossText,
    getDungeonText,
    getFieldBossText,
    getNoSpawnText,
    getPetDungeons,
} from "./petLabels"

const pet = (id: number, source: Pet["source"] = "field") => {
    return { id: id, source: source } as unknown as Pet
}

const bossEntry = (confirmed: boolean) => {
    const entry = Object.entries(PET_BOSSES).find(([, boss]) => {
        return boss.confirmed === confirmed
    })

    return entry ? { id: Number(entry[0]), boss: entry[1] } : null
}

const NOT_A_BOSS = 999_999_999
// Regular dungeon monsters drop these (petDungeons.ts): Klaw in Draupnir,
// Naga Elite Priest in Draupnir and Shattered Arkanis, Krao Mutant (no
// open-world spawn) in Krao Cave.
const KLAW = 1005
const NAGA_ELITE_PRIEST = 1200
const KRAO_MUTANT = 1028

describe("getPetDungeons", () => {
    it("lists each dungeon once, in config order", () => {
        expect(getPetDungeons(pet(NAGA_ELITE_PRIEST))).toEqual([
            "Draupnir",
            "Shattered Arkanis",
        ])
    })

    it("is empty for a pet no dungeon monster drops", () => {
        expect(getPetDungeons(pet(NOT_A_BOSS))).toEqual([])
    })
})

describe("getDungeonText", () => {
    it("names one dungeon", () => {
        expect(getDungeonText(pet(KLAW))).toBe("Draupnir dungeon")
    })

    it("names several dungeons", () => {
        expect(getDungeonText(pet(NAGA_ELITE_PRIEST))).toBe(
            "Draupnir, Shattered Arkanis dungeons",
        )
    })

    it("is null for a pet no dungeon monster drops", () => {
        expect(getDungeonText(pet(NOT_A_BOSS))).toBeNull()
    })
})

describe("getBossText", () => {
    it("is null for a pet that isn't a boss's", () => {
        expect(getBossText(pet(NOT_A_BOSS))).toBeNull()
    })

    it("names a confirmed boss", () => {
        const entry = bossEntry(true)

        if (entry) {
            expect(getBossText(pet(entry.id))).toBe(
                `${entry.boss.dungeon} boss`,
            )
        }
    })

    it("marks an unconfirmed boss", () => {
        const entry = bossEntry(false)

        if (entry) {
            expect(getBossText(pet(entry.id))).toContain("(unconfirmed)")
        }
    })
})

describe("getFieldBossText", () => {
    it("names a pet only field bosses drop", () => {
        expect(getFieldBossText([{ fieldBoss: true }])).toBe("Field boss")
        expect(
            getFieldBossText([{ fieldBoss: true }, { fieldBoss: true }]),
        ).toBe("Field boss")
    })

    it("is null when a normal monster drops it too", () => {
        expect(getFieldBossText([{ fieldBoss: true }, {}])).toBeNull()
        expect(getFieldBossText([{ fieldBoss: false }])).toBeNull()
    })

    it("is null for a pet with no monsters", () => {
        expect(getFieldBossText([])).toBeNull()
    })
})

describe("getNoSpawnText", () => {
    it.each([
        ["field", "No tracked spawns"],
        ["other", "No open-world spawn: shop, quest, chest or dungeon"],
        ["special", "Special pet: no open-world spawn"],
    ] as const)("explains a %s pet", (source, text) => {
        expect(getNoSpawnText(pet(NOT_A_BOSS, source))).toBe(text)
    })

    it("names the dungeon for a pet without open-world spawns", () => {
        expect(getNoSpawnText(pet(KRAO_MUTANT, "other"))).toBe(
            "Krao Cave dungeon",
        )
    })
})

describe("describePetSpawns", () => {
    it("lists maps in map order", () => {
        expect(
            describePetSpawns(pet(NOT_A_BOSS), { altgard: 69, verteron: 377 }),
        ).toBe("Verteron 377 · Altgard 69")
    })

    it("skips maps with none", () => {
        expect(describePetSpawns(pet(NOT_A_BOSS), { verteron: 0 })).toBe(
            "No tracked spawns",
        )
    })

    it("explains non-field pets", () => {
        expect(describePetSpawns(pet(NOT_A_BOSS, "special"), {})).toBe(
            "Special pet: no open-world spawn",
        )
    })

    it("says when only field bosses drop it", () => {
        expect(
            describePetSpawns(pet(NOT_A_BOSS), { verteron: 1 }, [
                { fieldBoss: true },
            ]),
        ).toBe("Verteron 1 · Field boss")
    })

    it("doesn't call a pet with no spawns a field boss's", () => {
        expect(
            describePetSpawns(pet(NOT_A_BOSS), {}, [{ fieldBoss: true }]),
        ).toBe("No tracked spawns")
    })

    it("adds the boss for a field pet that's also one", () => {
        const entry = Object.entries(PET_BOSSES)[0]

        expect(describePetSpawns(pet(Number(entry[0])), { verteron: 2 })).toBe(
            `Verteron 2 · ${getBossText(pet(Number(entry[0])))}`,
        )
    })

    it("adds the dungeons for a field pet their monsters drop", () => {
        expect(describePetSpawns(pet(KLAW), { verteron: 28 })).toBe(
            "Verteron 28 · Draupnir dungeon",
        )
    })
})
