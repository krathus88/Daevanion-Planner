import { getServer } from "@timers/config/servers"
import { getArenaTaskWeek, updateArenaRecord } from "@tracker/logic/arenaWeeks"
import { getCorridorsUsed, getPityUsed } from "@tracker/logic/corridors"
import { getEnergyPeriod } from "@tracker/logic/odyleEnergy"
import { getResetPeriods } from "@tracker/logic/resetPeriods"
import { getTaskOwner } from "@tracker/logic/taskOwners"
import {
    getTasks,
    setCubeKeys,
    setSeasonCoins,
} from "@tracker/logic/trackerEdits"
import type {
    CorridorRecord,
    TaskCount,
    TaskEntries,
    TrackerCharacter,
    TrackerData,
    TrackerTask,
} from "@tracker/types"
import {
    ARENA_PLAYED,
    ARENA_TASKS,
    ARENA_WON,
    BAG_STORAGE,
    CHARACTER_STORAGE,
    CORRIDOR_TASK,
    CORRIDORS,
    getCorridorTaskId,
    CRAFT_TASKS,
    DUTY_TASK,
    EMERGENCY_SUPPLY,
    ENERGY_COUNTER,
    FACTION_NUMBERS,
    getServerId,
    HIDDEN_CUBE_KEYS,
    LIMIT_TASKS,
    OATH_COIN,
    PITY_CORRIDOR_TASK,
    SHOP_TASKS,
    SUPPLY_TASK,
    TASK_COUNTERS,
    USED_COUNTERS,
} from "./gameIds"
import type { GameSnapshot } from "./gameSnapshot"

// An arena record and the week's totals sent this close together came in one
// load (the companion stamps each section as it arrives).
const ARENA_SAME_LOAD_MS = 60_000

// The tracker's character for a snapshot: same name (any case) on the same
// server. Characters it doesn't have are left for the user to add (the
// Tracker page asks, see getNewGameCharacters).
const findCharacter = (data: TrackerData, snapshot: GameSnapshot) => {
    const server = getServerId(snapshot.character.server)
    const name = snapshot.character.name.toLowerCase()

    return data.characters.find((character) => {
        return (
            character.server === server &&
            character.name.trim().toLowerCase() === name
        )
    })
}

const setOwnerItem = <T>(
    record: Record<string, Record<string, T>>,
    owner: string,
    taskId: string,
    item: T,
) => {
    return { ...record, [owner]: { ...record[owner], [taskId]: item } }
}

const applyCounters = (
    data: TrackerData,
    character: TrackerCharacter,
    snapshot: GameSnapshot,
) => {
    if (snapshot.counters === undefined || snapshot.countersAt === undefined) {
        return data
    }

    const counters = snapshot.counters
    const periods = getResetPeriods(snapshot.countersAt)
    // Counters at 0 are left out of the snapshot.
    const energy = counters[ENERGY_COUNTER] ?? [0, 0]
    const energyLeft: TaskEntries = {
        period: getEnergyPeriod(snapshot.countersAt),
        base: energy[0],
        bonus: energy[1],
    }
    let next: TrackerData = {
        ...data,
        energy: { ...data.energy, [character.id]: energyLeft },
    }

    for (const task of getTasks(data)) {
        const usedId = USED_COUNTERS[task.id]

        if (usedId !== undefined && task.recharge === undefined) {
            const [left] = counters[usedId] ?? [0, 0]

            next = setWeeklyCount(next, task, character, {
                value: Math.max(task.cap - left, 0),
                at: snapshot.countersAt,
                server: false,
            })
            continue
        }

        const counterId = TASK_COUNTERS[task.id]

        if (counterId === undefined || task.recharge === undefined) {
            continue
        }

        const [base, bonus] = counters[counterId] ?? [0, 0]
        const entries: TaskEntries = {
            period: periods[task.reset],
            base: Math.min(base, task.cap),
            bonus: Math.min(bonus, task.bonusCap ?? 0),
        }

        next = {
            ...next,
            entries: setOwnerItem(
                next.entries,
                getTaskOwner(task, character),
                task.id,
                entries,
            ),
        }
    }

    return next
}

// A weekly count the game read at `at`. A count from an earlier week than the
// tracker's is stale. A server-wide count only grows within a week, so a
// lower one there is another character's older news.
const setWeeklyCount = (
    data: TrackerData,
    task: TrackerTask,
    character: TrackerCharacter,
    read: { value: number; at: number; server: boolean },
) => {
    const owner = getTaskOwner(task, character)
    const before = data.counts[owner]?.[task.id]
    const count: TaskCount = {
        period: getResetPeriods(read.at)[task.reset],
        count: Math.min(read.value, task.cap),
    }

    if (
        before !== undefined &&
        (before.period > count.period ||
            (read.server &&
                before.period === count.period &&
                before.count > count.count))
    ) {
        return data
    }

    return {
        ...data,
        counts: setOwnerItem(data.counts, owner, task.id, count),
    }
}

// Weekly crafting limits (Odyle Energy by Substance Morph).
const applyCrafts = (
    data: TrackerData,
    character: TrackerCharacter,
    snapshot: GameSnapshot,
) => {
    if (snapshot.crafts === undefined) {
        return data
    }

    let next = data

    for (const task of getTasks(data)) {
        const source = CRAFT_TASKS[task.id]
        const craft = source && snapshot.crafts[source.recipe]

        if (source === undefined || craft === undefined) {
            continue
        }

        const [server, own, at] = craft
        const isServer = source.limit === "server"

        next = setWeeklyCount(next, task, character, {
            value: isServer ? server : own,
            at: at,
            server: isServer,
        })
    }

    return next
}

// Weekly purchase counts (Odyle Energy from the shop, Command quests). A
// weekly shop lists only entries bought this week, so of a task's entries
// only those read in the same week as its newest one count.
const applyLimits = (
    data: TrackerData,
    character: TrackerCharacter,
    snapshot: GameSnapshot,
) => {
    if (snapshot.limits === undefined) {
        return data
    }

    let next = data

    for (const task of getTasks(data)) {
        const source = LIMIT_TASKS[task.id]
        const limits = snapshot.limits
        const reads = (source?.limits ?? [])
            .map((id) => limits[id])
            .filter((read) => read !== undefined)

        if (source === undefined || reads.length === 0) {
            continue
        }

        const at = Math.max(...reads.map(([, readAt]) => readAt))
        const week = getResetPeriods(at)[task.reset]
        const value = reads
            .filter(
                ([, readAt]) => getResetPeriods(readAt)[task.reset] === week,
            )
            .reduce((total, [count]) => total + count, 0)

        next = setWeeklyCount(next, task, character, {
            value: value,
            at: at,
            server: source.scope === "server",
        })
    }

    return next
}

// Hidden Cube keys, bound ones too, in the bag and Character Storage.
const applyCubeKeys = (
    data: TrackerData,
    character: TrackerCharacter,
    snapshot: GameSnapshot,
) => {
    if (snapshot.items === undefined) {
        return data
    }

    let count = 0

    for (const storage of [BAG_STORAGE, CHARACTER_STORAGE]) {
        for (const key of HIDDEN_CUBE_KEYS) {
            count += snapshot.items[storage]?.[key] ?? 0
            count += snapshot.bound?.[storage]?.[key] ?? 0
        }
    }

    return setCubeKeys(data, character.id, count)
}

// Season Coins (Oath Coins), in the bag and Character Storage.
const applySeasonCoins = (
    data: TrackerData,
    character: TrackerCharacter,
    snapshot: GameSnapshot,
) => {
    if (snapshot.items === undefined) {
        return data
    }

    let count = 0

    for (const storage of [BAG_STORAGE, CHARACTER_STORAGE]) {
        count += snapshot.items[storage]?.[OATH_COIN] ?? 0
        count += snapshot.bound?.[storage]?.[OATH_COIN] ?? 0
    }

    return setSeasonCoins(data, character.id, count)
}

// A delivered Emergency card completes the daily supply request task.
const applySupply = (
    data: TrackerData,
    character: TrackerCharacter,
    snapshot: GameSnapshot,
) => {
    const task = getTasks(data).find((item) => item.id === SUPPLY_TASK)

    if (
        task === undefined ||
        snapshot.supply === undefined ||
        snapshot.supplyAt === undefined
    ) {
        return data
    }

    const at = snapshot.supplyAt
    const emergency = snapshot.supply.find((group) => {
        return (
            group.kind === EMERGENCY_SUPPLY &&
            group.start <= at &&
            at < group.end
        )
    })

    if (emergency === undefined) {
        return data
    }

    const count: TaskCount = {
        period: getResetPeriods(at)[task.reset],
        count: emergency.delivered > 0 ? Math.min(1, task.cap) : 0,
    }

    return {
        ...data,
        counts: setOwnerItem(
            data.counts,
            getTaskOwner(task, character),
            task.id,
            count,
        ),
    }
}

// Duty quests turned in today, from the daily duty board (server-wide). A
// board past its expiry is yesterday's and says nothing about today; a lower
// count in the same day is another character's older news.
const applyDuty = (
    data: TrackerData,
    character: TrackerCharacter,
    snapshot: GameSnapshot,
) => {
    const task = getTasks(data).find((item) => item.id === DUTY_TASK)

    if (
        task === undefined ||
        snapshot.duty === undefined ||
        snapshot.dutyAt === undefined
    ) {
        return data
    }

    const [done, ends] = snapshot.duty
    const at = snapshot.dutyAt

    if (ends <= at) {
        return data
    }

    const owner = getTaskOwner(task, character)
    const before = data.counts[owner]?.[task.id]
    const count: TaskCount = {
        period: getResetPeriods(at)[task.reset],
        count: Math.min(done, task.cap),
    }

    if (
        before !== undefined &&
        (before.period > count.period ||
            (before.period === count.period && before.count > count.count))
    ) {
        return data
    }

    return {
        ...data,
        counts: setOwnerItem(data.counts, owner, task.id, count),
    }
}

// One-off goals from a shop's lifetime purchase counts, once the character
// opened that shop (an entry missing from its list was never bought).
const applyShops = (
    data: TrackerData,
    character: TrackerCharacter,
    snapshot: GameSnapshot,
) => {
    const at = snapshot.shopsAt

    if (snapshot.shops === undefined || at === undefined) {
        return data
    }

    const periods = getResetPeriods(at)
    let next = data

    for (const task of getTasks(data)) {
        const source = SHOP_TASKS[task.id]
        const counts = source && snapshot.shops[source.shop]

        if (counts === undefined) {
            continue
        }

        const count: TaskCount = {
            period: periods[task.reset],
            count: Math.min(
                source.entries.reduce((sum, entry) => {
                    return sum + (counts[entry] ?? 0)
                }, 0),
                task.cap,
            ),
        }

        next = {
            ...next,
            counts: setOwnerItem(
                next.counts,
                getTaskOwner(task, character),
                task.id,
                count,
            ),
        }
    }

    return next
}

// This week's matches and wins from a progress counter: 0 unless it changed
// this week (missing: not lately).
const readWeekly = (snapshot: GameSnapshot, id: string, period: number) => {
    const [count, at] = snapshot.progress?.[id] ?? [0, 0]

    return getResetPeriods(at).weekly === period ? count : 0
}

// Arena tasks from the lifetime record per mode: this week's share is the
// record minus where it stood at the weekly reset (arenaWeeks). The week's
// totals check that start; without one the tasks stay manual this week and
// the card warns.
const applyArena = (
    data: TrackerData,
    character: TrackerCharacter,
    snapshot: GameSnapshot,
) => {
    const at = snapshot.arenaAt
    const before = data.arena[character.id]

    if (
        snapshot.arena === undefined ||
        at === undefined ||
        (before !== undefined && before.seen.at >= at)
    ) {
        return data
    }

    const period = getResetPeriods(at).weekly
    // The totals come in the same load as the record.
    const withTotals =
        snapshot.progressAt !== undefined &&
        Math.abs(snapshot.progressAt - at) < ARENA_SAME_LOAD_MS
    const record = updateArenaRecord(
        before,
        { period: period, at: at, modes: snapshot.arena },
        withTotals
            ? {
                  played: readWeekly(snapshot, ARENA_PLAYED, period),
                  won: readWeekly(snapshot, ARENA_WON, period),
              }
            : null,
    )
    let next: TrackerData = {
        ...data,
        arena: { ...data.arena, [character.id]: record },
    }

    for (const task of getTasks(data)) {
        const week = ARENA_TASKS[task.id] && getArenaTaskWeek(record, task.id)

        if (week === undefined || week === null) {
            continue
        }

        next = {
            ...next,
            counts: setOwnerItem(
                next.counts,
                getTaskOwner(task, character),
                task.id,
                {
                    period: getResetPeriods(at)[task.reset],
                    count: Math.min(week, task.cap),
                },
            ),
        }
    }

    return next
}

// The corridors a server's faction holds after a siege, from the game's
// artifact owners (artifact id → faction number).
export const toCorridorHold = (
    serverId: string,
    artifacts: Record<string, number>,
    siegeEnd: number,
): CorridorRecord => {
    const faction = FACTION_NUMBERS[getServer(serverId).faction]

    return {
        period: getResetPeriods(siegeEnd).siege,
        at: siegeEnd,
        artifacts: CORRIDORS.filter((corridor) => {
            return artifacts[corridor.artifact] === faction
        }).map((corridor) => corridor.artifact),
    }
}

// Sets the corridor rows of every character on the server whose entrances
// were read since its siege: each held corridor is its own row, done once
// its entrance is used. With none held, the pity corridor's row counts the
// chests claimed.
const countCorridors = (data: TrackerData, serverId: string) => {
    const task = getTasks(data).find((item) => item.id === CORRIDOR_TASK)
    const hold = data.corridorHolds[serverId]

    if (task === undefined || hold === undefined) {
        return data
    }

    let next = data

    for (const other of data.characters) {
        const claimed =
            other.server === serverId
                ? getPityUsed(hold, data.pityLeft[other.id])
                : null

        if (claimed !== null) {
            next = {
                ...next,
                counts: setOwnerItem(
                    next.counts,
                    other.id,
                    PITY_CORRIDOR_TASK,
                    { period: hold.period, count: claimed },
                ),
            }
        }

        const used =
            other.server === serverId
                ? getCorridorsUsed(hold, data.corridorsLeft[other.id])
                : null

        for (const artifact of used === null ? [] : hold.artifacts) {
            next = {
                ...next,
                counts: setOwnerItem(
                    next.counts,
                    other.id,
                    getCorridorTaskId(artifact),
                    {
                        period: hold.period,
                        count: used?.includes(artifact) ? 1 : 0,
                    },
                ),
            }
        }
    }

    return next
}

// A server's holdings shared by another member's companion (see
// tracker/shared/sharedCorridorHolds): taken unless the tracker already has
// a later siege's, or the same; only for servers it has characters on.
export const applyCorridorHold = (
    data: TrackerData,
    serverId: string,
    hold: CorridorRecord,
) => {
    const before = data.corridorHolds[serverId]

    if (
        !data.characters.some((character) => character.server === serverId) ||
        (before !== undefined &&
            (before.at > hold.at ||
                (before.at === hold.at &&
                    before.artifacts.join() === hold.artifacts.join())))
    ) {
        return data
    }

    return countCorridors(
        {
            ...data,
            corridorHolds: { ...data.corridorHolds, [serverId]: hold },
        },
        serverId,
    )
}

// Abyss corridors. The corridors a faction holds after a siege are its
// server's (any character there can tell); each character then has one
// entrance per corridor, used on entering (the companion drops it then). The
// task has a 0/1 row per held corridor (getCorridorTaskId), set for every
// character on the server whose entrances were read since the siege.
const applyCorridors = (
    data: TrackerData,
    character: TrackerCharacter,
    snapshot: GameSnapshot,
) => {
    let holds = data.corridorHolds
    let left = data.corridorsLeft
    let pity = data.pityLeft

    if (snapshot.artifacts && snapshot.siegeEnd !== undefined) {
        const hold = toCorridorHold(
            character.server,
            snapshot.artifacts,
            snapshot.siegeEnd,
        )
        const before = holds[character.server]

        if (before === undefined || before.at <= hold.at) {
            holds = { ...holds, [character.server]: hold }
        }
    }

    if (snapshot.corridorsAt !== undefined) {
        const open = snapshot.corridors ?? []
        const record: CorridorRecord = {
            period: getResetPeriods(snapshot.corridorsAt).siege,
            at: snapshot.corridorsAt,
            artifacts: CORRIDORS.filter((corridor) => {
                return open.includes(corridor.counter)
            }).map((corridor) => corridor.artifact),
        }
        const before = left[character.id]

        if (before === undefined || before.at <= record.at) {
            left = { ...left, [character.id]: record }
        }
    }

    if (snapshot.pityAt !== undefined) {
        const before = pity[character.id]

        if (before === undefined || before.at <= snapshot.pityAt) {
            pity = {
                ...pity,
                [character.id]: {
                    at: snapshot.pityAt,
                    left: snapshot.pity ?? 0,
                },
            }
        }
    }

    if (
        holds === data.corridorHolds &&
        left === data.corridorsLeft &&
        pity === data.pityLeft
    ) {
        return data
    }

    return countCorridors(
        {
            ...data,
            corridorHolds: holds,
            corridorsLeft: left,
            pityLeft: pity,
        },
        character.server,
    )
}

// The game's values replace what the tracker had: the game is the real data.
export const applyToTracker = (
    data: TrackerData,
    snapshot: GameSnapshot,
): TrackerData => {
    const character = findCharacter(data, snapshot)

    if (character === undefined) {
        return data
    }

    const withCounters = applyCounters(data, character, snapshot)
    const withKeys = applyCubeKeys(withCounters, character, snapshot)
    const withCoins = applySeasonCoins(withKeys, character, snapshot)
    const withSupply = applySupply(withCoins, character, snapshot)
    const withDuty = applyDuty(withSupply, character, snapshot)
    const withArena = applyArena(withDuty, character, snapshot)
    const withShops = applyShops(withArena, character, snapshot)

    const withCrafts = applyCrafts(withShops, character, snapshot)
    const withLimits = applyLimits(withCrafts, character, snapshot)

    return applyCorridors(withLimits, character, snapshot)
}
