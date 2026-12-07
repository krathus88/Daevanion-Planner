import { setStoredItem } from "@account/sync/syncMeta"
import { keepUnchanged } from "@common/keepUnchanged"
import { getCurrentPetId } from "@pets/config/petIdChanges"
import {
    isPetLevel,
    isPetSouls,
    levelFromSouls,
    PET_LEVELS,
} from "@pets/logic/petLevels"
import { SHOP_SOURCE_IDS, type ShopSourceId } from "@pets/config/shopSources"
import { isRecord } from "@planner/storage/isRecord"

export type PetCollection = {
    // Pet Insight level (1-3) by pet id; missing means locked.
    levels: Record<string, number>
    // Total souls by pet id; missing means just reaching its level. Always
    // agrees with levels: a locked pet can have up to 4.
    souls: Record<string, number>
    // Pet Insight levels whose pets the list and map leave out.
    hiddenLevels: number[]
    // Where a pet can be had (the Shop check's sources): the list and map
    // keep only pets from any of these; empty keeps all.
    shownSources: ShopSourceId[]
    // The panel above the map is shrunk to one line.
    minimized: boolean
    // The pet list is folded away beside the map.
    listMinimized: boolean
    // The "set your levels" tip was closed.
    tipDismissed: boolean
}

const KEY = "daevanion:pets:v1:collection"
const CHANGE_EVENT = "daevanion-pets-change"

const DEFAULT_COLLECTION: PetCollection = {
    levels: {},
    souls: {},
    hiddenLevels: [],
    shownSources: [],
    minimized: false,
    listMinimized: false,
    tipDismissed: false,
}

const pickHiddenLevels = (value: Record<string, unknown>) => {
    // Before per-level options, one switch hid every unlocked pet.
    if (value.hideUnlocked === true) {
        return PET_LEVELS
    }

    const stored = value.hiddenLevels

    if (!Array.isArray(stored)) {
        return DEFAULT_COLLECTION.hiddenLevels
    }

    // Known levels only, in order, without repeats.
    return PET_LEVELS.filter((level) => stored.includes(level))
}

// Known sources only, in display order, without repeats.
const pickShownSources = (value: Record<string, unknown>) => {
    const stored = value.shownSources

    if (!Array.isArray(stored)) {
        return DEFAULT_COLLECTION.shownSources
    }

    return SHOP_SOURCE_IDS.filter((source) => stored.includes(source))
}

// Keys by pet id as it is now: an old placeholder id moves to the pet's real
// id, unless that id has its own value already (then the old one is dropped).
const renamePetIds = (record: Record<string, unknown>) => {
    const renamed: Record<string, unknown> = {}

    for (const [id, value] of Object.entries(record)) {
        const current = String(getCurrentPetId(Number(id)))

        if (current === id || !(current in record)) {
            renamed[current] = value
        }
    }

    return renamed
}

const pickLevels = (value: Record<string, unknown>) => {
    const levels: Record<string, number> = {}

    if (isRecord(value.levels)) {
        for (const [id, level] of Object.entries(renamePetIds(value.levels))) {
            if (isPetLevel(level)) {
                levels[id] = level
            }
        }
    } else if (isRecord(value.souls)) {
        // Older saves kept soul counts; keep the level they reached.
        for (const [id, souls] of Object.entries(renamePetIds(value.souls))) {
            const level = typeof souls === "number" ? levelFromSouls(souls) : 0

            if (level > 0) {
                levels[id] = level
            }
        }
    }

    return levels
}

// A level set where souls aren't known, like on an older version of the site,
// wins over souls that no longer agree with it.
const pickSouls = (
    value: Record<string, unknown>,
    levels: Record<string, number>,
) => {
    const souls: Record<string, number> = {}

    if (isRecord(value.souls)) {
        for (const [id, count] of Object.entries(renamePetIds(value.souls))) {
            if (
                isPetSouls(count) &&
                levelFromSouls(count) === (levels[id] ?? 0)
            ) {
                souls[id] = count
            }
        }
    }

    return souls
}

const parse = (raw: string | null): PetCollection => {
    if (raw === null) {
        return DEFAULT_COLLECTION
    }

    try {
        const value: unknown = JSON.parse(raw)

        if (!isRecord(value)) {
            return DEFAULT_COLLECTION
        }

        const levels = pickLevels(value)

        return {
            levels: levels,
            souls: pickSouls(value, levels),
            hiddenLevels: pickHiddenLevels(value),
            shownSources: pickShownSources(value),
            minimized: value.minimized === true,
            listMinimized: value.listMinimized === true,
            tipDismissed: value.tipDismissed === true,
        }
    } catch {
        return DEFAULT_COLLECTION
    }
}

// useSyncExternalStore needs the same object back until the data changes.
let cached: { raw: string | null; collection: PetCollection } | null = null

const readRaw = () => {
    try {
        return window.localStorage.getItem(KEY)
    } catch {
        // Storage is blocked; fall back to the defaults.
        return null
    }
}

export const readPetCollection = () => {
    const raw = readRaw()

    if (!cached || cached.raw !== raw) {
        // Parts the change left alone keep their identity: only what changed
        // re-renders.
        cached = {
            raw: raw,
            collection: keepUnchanged(cached?.collection, parse(raw)),
        }
    }

    return cached.collection
}

export const writePetCollection = (collection: PetCollection) => {
    try {
        setStoredItem(KEY, JSON.stringify(collection))
    } catch {
        // Nothing to do: the change only lasts until the page reloads.
        cached = { raw: readRaw(), collection: collection }
    }

    window.dispatchEvent(new Event(CHANGE_EVENT))
}

export const subscribeToPetCollection = (onChange: () => void) => {
    const handleStorageChange = (event: StorageEvent) => {
        if (event.key === null || event.key === KEY) {
            onChange()
        }
    }

    window.addEventListener(CHANGE_EVENT, onChange)
    window.addEventListener("storage", handleStorageChange)

    return () => {
        window.removeEventListener(CHANGE_EVENT, onChange)
        window.removeEventListener("storage", handleStorageChange)
    }
}
