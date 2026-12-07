// Pets whose soul also drops from a dungeon's regular monsters (not its
// boss: that's petBosses.ts). Kept by hand, seen in game (r/Aion2 "Pet
// farming in dungeons", 2026-12); the Pet Atlas has no dungeon data. Keyed
// by pet id. The companion's shop panel tags them too: rerun npm run
// pets:shop after a change.
export type DungeonMode = "exploration" | "conquest"

export type PetDungeonMonsters = {
    dungeon: string
    // The difficulty the count was taken in; none when not known.
    mode?: DungeonMode
    // How many a run has, like "~10" or "Lots".
    count?: string
    note?: string
}

export const DUNGEON_MODE_NAMES: Record<DungeonMode, string> = {
    exploration: "Exploration",
    conquest: "Conquest",
}

const KRAO = "Krao Cave"
const DRAUPNIR = "Draupnir"
const URUGUGU = "Urugugu"
const VAKRON = "Vakron"
const FIRE_TEMPLE = "Fire Temple"
const HORN_DEN = "Ferocious Horn Den"
const ARKANIS = "Shattered Arkanis"
const DEUS = "Deus Research"

export const PET_DUNGEON_MONSTERS: Record<number, PetDungeonMonsters[]> = {
    // Krao Test Subject
    1068: [
        {
            dungeon: KRAO,
            mode: "conquest",
            count: "Lots",
            note: "Only the big-headed Enhanced ones count",
        },
    ],
    // Krao Mutant
    1028: [
        {
            dungeon: KRAO,
            mode: "conquest",
            count: "~10",
            note: "Only 2 in Exploration",
        },
    ],
    // Krao Seal Guardian
    1107: [{ dungeon: KRAO, mode: "conquest", count: "1" }],
    // Klaw
    1005: [{ dungeon: DRAUPNIR, mode: "conquest", count: "14" }],
    // Parasite Swarm
    1159: [
        {
            dungeon: DRAUPNIR,
            mode: "conquest",
            count: "~14",
            note: "Some patrol out of reach",
        },
    ],
    // Swarm
    1013: [
        {
            dungeon: DRAUPNIR,
            mode: "conquest",
            count: "Lots",
            note: "Eggs don't count",
        },
    ],
    // Nagarant Guardian Warrior
    1030: [
        {
            dungeon: DRAUPNIR,
            mode: "conquest",
            count: "8",
            note: "Only 3 in Exploration",
        },
    ],
    // Naga Elite Priest
    1200: [
        { dungeon: DRAUPNIR, mode: "conquest", count: "3" },
        { dungeon: ARKANIS },
    ],
    // Aullaeu Shaman
    1040: [{ dungeon: URUGUGU, mode: "conquest", count: "~10" }],
    // Konutin Worker
    1031: [{ dungeon: URUGUGU, mode: "conquest", count: "~10" }],
    // Pino
    1087: [{ dungeon: URUGUGU, mode: "conquest", count: "~3" }],
    // Pino Worker
    1088: [{ dungeon: URUGUGU, mode: "conquest", count: "~4" }],
    // Lesser Earth Spirit
    1164: [{ dungeon: VAKRON, mode: "exploration", count: "8" }],
    // Intermediate Earth Spirit
    1165: [{ dungeon: VAKRON, mode: "exploration", count: "Lots" }],
    // Superior Earth Spirit (the post's "Greater")
    1166: [{ dungeon: VAKRON, mode: "exploration", count: "Lots" }],
    // Aberrant Bee
    1118: [{ dungeon: VAKRON, mode: "exploration", count: "Lots" }],
    // Eternal Coradon
    1134: [{ dungeon: VAKRON, mode: "exploration", count: "9" }],
    // Giant Bee
    1059: [{ dungeon: VAKRON, mode: "exploration", count: "2" }],
    // Odyle Stone Spirit
    1127: [{ dungeon: VAKRON, mode: "exploration", count: "1" }],
    // Flame Barghest
    1199: [{ dungeon: FIRE_TEMPLE, mode: "exploration" }],
    // Lesser Fire Spirit
    1213: [{ dungeon: FIRE_TEMPLE, mode: "exploration" }],
    // Intermediate Fire Spirit
    1187: [{ dungeon: FIRE_TEMPLE, mode: "exploration" }],
    // Ashen Spider
    1114: [{ dungeon: FIRE_TEMPLE, mode: "exploration" }],
    // Superior Fire Spirit
    1096: [{ dungeon: FIRE_TEMPLE, mode: "exploration", count: "~10" }],
    // Flame Stone Guardian Statue
    1167: [{ dungeon: FIRE_TEMPLE, mode: "exploration", count: "~10" }],
    // Decomposed Lupyllini
    1202: [{ dungeon: HORN_DEN, mode: "exploration", count: "10" }],
    // Duduka Trebuchet Worker
    1173: [{ dungeon: HORN_DEN, mode: "exploration", count: "~10" }],
    // Duduka Worker
    1172: [{ dungeon: HORN_DEN, mode: "exploration", count: "~10" }],
    // Potcrab
    1007: [{ dungeon: HORN_DEN, mode: "exploration", count: "10" }],
    // Addicted Shulak Cart Worker
    1193: [{ dungeon: HORN_DEN, mode: "exploration", count: "4" }],
    // Lesser Water Spirit
    1168: [{ dungeon: ARKANIS }],
    // Intermediate Water Spirit
    1169: [{ dungeon: ARKANIS }],
    // Superior Water Spirit
    1155: [{ dungeon: ARKANIS }],
    // Ultimate Water Spirit
    1090: [{ dungeon: ARKANIS }],
    // Krall Warshaman
    1017: [{ dungeon: DEUS }],
    // Krall Warrior
    1026: [{ dungeon: DEUS }],
}
