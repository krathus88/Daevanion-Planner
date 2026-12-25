import type { BoardId } from "@config/boards"
import type { ClassId } from "@config/classPresets/classInfo"
import type { ProfessionId } from "@crafting/config/professions"
import { SERVERS } from "@timers/config/servers"

// The game's numbers for things, read from real captures (client revision
// 3535, Nov 2026). A patch can change them; unknown ones are left alone.

// Class numbers seen on real characters (4 x the class index in board ids,
// plus 2).
export const GAME_CLASSES: Record<number, ClassId> = {
    6: "gladiator",
    10: "templar",
    14: "ranger",
    18: "assassin",
    22: "spirit-master",
    26: "sorcerer",
    30: "cleric",
    34: "chanter",
    // Skips 38 and 42 (Krabby, 2026-12-25).
    46: "brawler",
}

// Server numbers follow the pair order: 1301-1323 Elyos, 2301-2323
// Asmodians (the same numbering NotMeter uses).
export const getServerId = (number: number) => {
    let index = 0

    for (const server of SERVERS) {
        const base = server.faction === "elyos" ? 1301 : 2301

        if (base + Math.floor(index / 2) === number) {
            return server.id
        }

        index++
    }

    return null
}

// Odyle Energy: [recharged, extra].
// Crafting professions as the game numbers them (its crafting window's
// order, checked 2026-11-12). Levels count on across ranks, like the site's.
export const GAME_PROFESSIONS: Record<string, ProfessionId> = {
    "1": "blacksmithing",
    "2": "armorsmithing",
    "3": "handicrafting",
    "4": "alchemy",
    "5": "cooking",
}

// Daevanion boards as the game numbers them.
export const GAME_BOARDS: Record<string, BoardId> = {
    "1": "nezekan",
    "2": "zikel",
    "3": "vaizel",
    "4": "triniel",
    "5": "ariel",
    "6": "azphel",
    "7": "marchutan",
}

export const ENERGY_COUNTER = "60000001"

// The tracker task the Abyss corridors fill.
export const CORRIDOR_TASK = "corridors"

// Abyss corridors: the artifact whose holder's faction gets it (one entrance
// per character after each Artifact Siege) and the counter that is its
// entrance. Reshanta's Root and Sulfur Tree Island were checked in a
// recording (2026-11-13: entering each used that counter); Siel's Wings is
// assumed to follow the same numbering.
export const CORRIDORS = [
    { artifact: "1001", counter: "10000001", name: "Reshanta's Root" },
    { artifact: "1002", counter: "10000002", name: "Sulfur Tree Island" },
    { artifact: "1003", counter: "10000003", name: "Siel's Wings" },
]

// Each held corridor is its own row of the Corridors task (see
// tracker/logic/corridors): its id, counted 0/1.
export const getCorridorTaskId = (artifact: string) => {
    return `${CORRIDOR_TASK}:${artifact}`
}

// The row of the pity corridor, which a faction holding no artifact gets
// instead: its chests per character after each siege.
export const PITY_CORRIDOR_TASK = getCorridorTaskId("pity")
export const PITY_CHESTS = 3

export const isCorridorTask = (taskId: string) => {
    return taskId === CORRIDOR_TASK || taskId.startsWith(`${CORRIDOR_TASK}:`)
}

// The game's faction numbers in artifact owners.
export const FACTION_NUMBERS = { elyos: 1, asmodians: 2 } as const

// Tracker tasks the game counts: task id → counter id ([entries, bonus]).
export const TASK_COUNTERS: Record<string, string> = {
    "shugo-festival": "1",
    nightmare: "4",
    invasion: "8",
    "unknown-fissure": "101",
    "ascension-trial": "80000001",
}

// Weekly tasks done by using a counter's entries: task id → counter id (entries
// left; the task counts its cap minus those). Ludra's entry is 1 a week (every
// character read 1 until Kryx cleared it, 2026-11-21).
export const USED_COUNTERS: Record<string, string> = {
    ludra: "90000002",
}

// Tracker tasks a weekly crafting limit counts: task id → the recipe and
// which of its counts (server-wide or the character's own).
export const CRAFT_TASKS: Record<
    string,
    { recipe: string; limit: "server" | "character" }
> = {
    "odyle-craft-server": { recipe: "31070001", limit: "server" },
    "odyle-craft": { recipe: "31070002", limit: "character" },
}

// Tracker tasks weekly purchase counts fill: task id → the ids it adds up
// (snapshot `limits`) and whether it's server-wide (its count then is the
// server's, read on any of its characters). 100339/100340 are the Odyle
// Energy shop's limits, 4 a week per character and 16 per server (1209/1210
// until the 2026-12-16 patch). The Command
// merchants' entries: 133019901 the Faction Command quest (any town's
// merchant), 134019901-904 the Abyss ones, 4 kinds of 5 (all recorded
// 2026-11-18).
// A one-off task works the same: its limit never resets. 100242 is the Wind
// Breeze Merchant's Stigma Shards, 20 per character (Krathy bought one,
// 2026-11-27; the limit reads 1 on the next login's shop opening).
export const LIMIT_TASKS: Record<
    string,
    { limits: string[]; scope: "server" | "character" }
> = {
    "odyle-shop": { limits: ["100339"], scope: "character" },
    "odyle-shop-server": { limits: ["100340"], scope: "server" },
    "command-faction": { limits: ["133019901"], scope: "server" },
    "command-abyss": {
        limits: ["134019901", "134019902", "134019903", "134019904"],
        scope: "server",
    },
    "shards-wind-breeze": { limits: ["100242"], scope: "character" },
}

// One-off tracker tasks a shop's lifetime purchase counts fill: task id →
// the shop and the entries it adds up. A shop's list leaves out entries never
// bought. The Abyss shop sells Stigma Shards in 4 stages of 50, one entry
// each (all four seen buying, 2026-11-14). The Shugo Festival shop sells
// Daevanion Crystals in 4 stages (10, 10, 15, 15), one entry each. Stigma
// Shards from the Nightmare and Shugo Festival shops: 50 each, one entry.
export const SHOP_TASKS: Record<string, { shop: string; entries: string[] }> = {
    "crystals-nightmare": { shop: "990003", entries: ["402024518"] },
    "crystals-shugo": {
        shop: "990007",
        entries: ["405015104", "405015133", "405015134", "405015135"],
    },
    "shards-nightmare": { shop: "990003", entries: ["402024517"] },
    "shards-shugo": { shop: "990007", entries: ["405015137"] },
    "shards-abyss": {
        shop: "990001",
        entries: ["401015113", "401015114", "401015115", "401015116"],
    },
}

// The shops of SHOP_TASKS, by id, as players call them.
export const SHOP_NAMES: Record<string, string> = {
    "990001": "Abyss shop",
    "990003": "Nightmare shop",
    "990007": "Shugo Festival shop",
}

// The Hidden Cube key items, kept per character: the tradable one and "Key:
// Hidden Cube (Bound)", an item of its own.
export const HIDDEN_CUBE_KEYS = ["630900003", "660900003"]

// The current season's Oath Coin, "Oath Coin: Season 2", a currency kept in
// the bag like Kinah: the tracker's Season Coins (seen in the bag at login,
// 2026-12-17). The plain Oath Coin (930100019) no longer counts.
export const OATH_COIN = "930100029"

// The supply request tab the daily task tracks.
export const EMERGENCY_SUPPLY = 1

// Arena tasks: task id → the game's arena mode (1 Arena 1v1, 2 Arena 5v5;
// checked 2026-11-12) and what they count. The game sends lifetime records per
// mode (arenaWeeks works out the week's).
export const ARENA_TASKS: Record<
    string,
    { mode: string; counts: "played" | "won" }
> = {
    "arena-participation": { mode: "2", counts: "played" },
    "arena-wins": { mode: "2", counts: "won" },
    "arena-1v1-participation": { mode: "1", counts: "played" },
    "arena-1v1-wins": { mode: "1", counts: "won" },
}

// Progress counters with this week's arena matches and wins, all modes
// together.
export const ARENA_PLAYED = "231210800"
export const ARENA_WON = "231210900"

// The tracker task the daily duty board counts.
export const DUTY_TASK = "duty-missions"

// The tracker task a delivered Emergency card completes.
export const SUPPLY_TASK = "supply-requests"

// Storage codes in a snapshot's items: the character's bag, Server Storage
// (the same on every character), Character Storage (its own bank) and the
// gear it has equipped.
export const BAG_STORAGE = "1"
export const SHARED_STORAGE = "2"
export const CHARACTER_STORAGE = "15"
export const EQUIPPED_STORAGE = "11"
