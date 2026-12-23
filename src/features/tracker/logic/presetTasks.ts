import { STARTER_TASKS, STARTS_IGNORED } from "@tracker/config/starterTasks"
import type { TrackerData, TrackerTask } from "@tracker/types"

export const STARTER_IDS = STARTER_TASKS.map((task) => task.id)

// Adds a starter task before the next starter task still in the list (or
// last); a task already there leaves the list as is.
export const insertPreset = (
    tasks: readonly TrackerTask[],
    preset: TrackerTask,
) => {
    const index = STARTER_TASKS.findIndex((task) => task.id === preset.id)

    if (index === -1 || tasks.some((task) => task.id === preset.id)) {
        return tasks
    }

    const laterIds = new Set(STARTER_IDS.slice(index + 1))
    const at = tasks.findIndex((task) => laterIds.has(task.id))
    const next = [...tasks]

    next.splice(at === -1 ? next.length : at, 0, { ...preset })

    return next
}

// Starter tasks that came out after the user's own list was saved join it;
// ones the list already knew stay removed if the user removed them.
export const addNewPresets = (
    tasks: readonly TrackerTask[],
    knownIds: readonly string[],
) => {
    const known = new Set(knownIds)
    let next = tasks

    for (const preset of STARTER_TASKS) {
        if (!known.has(preset.id)) {
            next = insertPreset(next, preset)
        }
    }

    return next
}

// Each owner's ignored tasks with `taskIds` added, without repeats.
export const addIgnored = (
    ignored: TrackerData["ignored"],
    owners: readonly string[],
    taskIds: readonly string[],
) => {
    if (taskIds.length === 0) {
        return ignored
    }

    const next = { ...ignored }

    for (const owner of owners) {
        const current = next[owner] ?? []
        const added = taskIds.filter((id) => !current.includes(id))

        if (added.length > 0) {
            next[owner] = [...current, ...added]
        }
    }

    return next
}

// Starter tasks that start ignored and the save didn't know of yet.
export const getNewIgnoredPresets = (knownIds: readonly string[]) => {
    return STARTS_IGNORED.filter((id) => !knownIds.includes(id))
}

const ARENA_5V5_IDS = ["arena-wins", "arena-participation"]

// Starter names that changed after release: task id → the old name and the
// new one. Not tied to the save's known presets. The Daily Dungeon became the
// Growth Dungeon (2026-12-17).
const RENAMED_PRESETS: Record<string, { from: string; to: string }> = {
    "unknown-fissure": { from: "Daily Dungeon", to: "Growth Dungeon" },
}

// Saves from before Arena 1v1 call the 5v5 tasks just "Arena", and saved
// starter tasks keep names that changed since; ones the user renamed keep
// their name.
export const renameOldPresets = (
    tasks: readonly TrackerTask[],
    knownIds: readonly string[],
) => {
    const oldArena = !knownIds.includes("arena-1v1-wins")

    return tasks.map((task) => {
        if (
            oldArena &&
            ARENA_5V5_IDS.includes(task.id) &&
            task.name === "Arena"
        ) {
            return { ...task, name: "Arena 5v5" }
        }

        const renamed = RENAMED_PRESETS[task.id]

        return renamed?.from === task.name
            ? { ...task, name: renamed.to }
            : task
    })
}

// Starter tasks the game made server-wide after release: Ascension Trial
// (2026-12-23). Not tied to the save's known presets.
const NOW_SHARED: readonly string[] = ["ascension-trial"]

// Saved copies from when these were per character count per server too.
export const shareOldPresets = (tasks: readonly TrackerTask[]) => {
    return tasks.map((task) => {
        return NOW_SHARED.includes(task.id) && !task.shared
            ? { ...task, shared: true }
            : task
    })
}

// Starter caps that went up after release: task id → the old caps and the new
// one. A saved copy still at an old cap takes the new one (one the user
// changed keeps theirs). The Nightmare and Shugo Festival shards went 35 → 50
// (2026-11-27), then 70 (2026-12-17). Not tied to the save's known presets:
// saves that already knew the newer tasks kept the old caps.
const RAISED_CAPS: Record<string, { from: number[]; to: number }> = {
    "shards-nightmare": { from: [35, 50], to: 70 },
    "shards-shugo": { from: [35, 50], to: 70 },
}

export const raiseOldCaps = (tasks: readonly TrackerTask[]) => {
    return tasks.map((task) => {
        const raised = RAISED_CAPS[task.id]

        return raised?.from.includes(task.cap)
            ? { ...task, cap: raised.to }
            : task
    })
}
