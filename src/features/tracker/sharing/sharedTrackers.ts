import { readAuth, subscribeToAuth } from "@account/auth"
import type { Tables } from "@account/database.types"
import { supabase } from "@account/supabaseClient"
import { keepUnchanged } from "@common/keepUnchanged"
import {
    isPageVisible,
    subscribeToPageVisibility,
} from "@common/pageVisibility"
import { parseTrackerData } from "@tracker/storage/trackerData"
import type { TrackerData } from "@tracker/types"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { applySharedGame } from "./applySharedGame"

// Another member's tracker as they share it with the user: a database
// trigger keeps a copy per viewer (tracker_views) with only the characters
// they show this viewer, no notes, plus the companion's item levels and
// power scores for them. `data` has the companion's newer game data applied
// (applySharedGame), so it's current while the owner's site is closed.
export type SharedTracker = {
    ownerId: string
    data: TrackerData
    // readGameGear's lines for the shown characters.
    gear: string
}

type ViewRow = Pick<Tables<"tracker_views">, "owner_id" | "value">

const TABLE = "tracker_views"
const COLUMNS = "owner_id, value"
const EMPTY: readonly SharedTracker[] = []

let trackers: readonly SharedTracker[] = EMPTY
// Whose view these are: they stay while the page is hidden.
let trackersUser: string | null = null
let channel: RealtimeChannel | null = null
let watchedUser: string | null = null
let channelCount = 0
let latestLoad = 0
let started = false
const listeners = new Set<() => void>()

const emit = () => {
    for (const listener of listeners) {
        listener()
    }
}

const getUserId = () => {
    const auth = readAuth()

    return auth.status === "signedIn" ? auth.userId : null
}

export const toSharedTracker = (row: ViewRow): SharedTracker => {
    const value = row.value
    const view =
        typeof value === "object" && value !== null && !Array.isArray(value)
            ? value
            : {}

    return {
        ownerId: row.owner_id,
        data: applySharedGame(parseTrackerData(value), view.game),
        gear: typeof view.gear === "string" ? view.gear : "",
    }
}

// Parts that didn't change keep their objects, so only what changed
// re-renders.
const keepOld = (next: SharedTracker) => {
    const old = trackers.find((tracker) => {
        return tracker.ownerId === next.ownerId
    })

    return keepUnchanged(old, next)
}

const putRow = (row: ViewRow) => {
    const next = keepOld(toSharedTracker(row))

    trackers = [
        ...trackers.filter((tracker) => tracker.ownerId !== next.ownerId),
        next,
    ]
    emit()
}

const removeOwner = (ownerId: string) => {
    trackers = trackers.filter((tracker) => tracker.ownerId !== ownerId)
    emit()
}

const load = async () => {
    const user = getUserId()
    const check = ++latestLoad

    if (user === null) {
        return
    }

    const { data, error } = await supabase.from(TABLE).select(COLUMNS)

    if (error || check !== latestLoad || user !== getUserId()) {
        return
    }

    trackers = data.map((row) => {
        return keepOld(toSharedTracker(row))
    })
    trackersUser = user
    emit()
}

// One owner's view, after Realtime said it changed (the message itself may
// be cut short for a large value).
const loadOwner = async (ownerId: string) => {
    const user = getUserId()
    const { data, error } = await supabase
        .from(TABLE)
        .select(COLUMNS)
        .eq("owner_id", ownerId)
        .maybeSingle()

    if (error || user !== getUserId()) {
        return
    }

    if (data === null) {
        removeOwner(ownerId)

        return
    }

    putRow(data)
}

const readOwnerId = (row: Partial<ViewRow>) => {
    return typeof row.owner_id === "string" ? row.owner_id : null
}

const update = () => {
    const user = listeners.size > 0 && isPageVisible() ? getUserId() : null

    // Signed out or another account: the old views never show.
    if (trackersUser !== null && trackersUser !== getUserId()) {
        trackers = EMPTY
        trackersUser = null
        emit()
    }

    if (user === watchedUser) {
        return
    }

    if (channel !== null) {
        void supabase.removeChannel(channel)
        channel = null
    }

    watchedUser = user

    if (user === null) {
        return
    }

    channel = supabase
        .channel(`${TABLE}:${user}:${++channelCount}`)
        .on<Tables<"tracker_views">>(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: TABLE,
                filter: `viewer_id=eq.${user}`,
            },
            (payload) => {
                const deleted = payload.eventType === "DELETE"
                const ownerId = readOwnerId(deleted ? payload.old : payload.new)

                if (ownerId === null) {
                    return
                }

                if (deleted) {
                    removeOwner(ownerId)
                } else {
                    void loadOwner(ownerId)
                }
            },
        )
        .subscribe((status) => {
            // Also on reconnects, to catch up on anything missed.
            if (status === "SUBSCRIBED") {
                void load()
            }
        })
}

export const readSharedTrackers = () => {
    return trackers
}

export const subscribeToSharedTrackers = (onChange: () => void) => {
    if (!started) {
        started = true
        subscribeToAuth(update)
        subscribeToPageVisibility(update)
    }

    listeners.add(onChange)
    update()

    return () => {
        listeners.delete(onChange)
        update()
    }
}
