import { readAuth, subscribeToAuth } from "@account/auth"
import { supabase } from "@account/supabaseClient"
import {
    isPageVisible,
    subscribeToPageVisibility,
} from "@common/pageVisibility"
import { parseOrNull } from "@common/schemas"
import type { RealtimeChannel } from "@supabase/supabase-js"
import * as v from "valibot"

// One person (the viewer) seeing another's (the owner's) tracker characters:
// asked for by the viewer, accepted or declined by the owner, who may hide
// characters from each viewer. Supabase table tracker_shares.
export type TrackerShare = {
    ownerId: string
    viewerId: string
    status: "pending" | "accepted"
    // The owner's character ids this viewer doesn't see (only the owner
    // gets them; a viewer always reads an empty list).
    hidden: string[]
    // The viewer asked with their own characters on offer: accepting both
    // ways shows them to the owner at once.
    offered: boolean
    // When it was asked for (ms).
    requestedAt: number
    // The other person's Discord name and id.
    name: string
    discordId: string | null
    // The user is the owner: the characters are theirs.
    own: boolean
}

// What asking to see someone's characters came to (request_tracker_share):
// sent, asked before (pending, accepted), no member with that Discord id
// who has logged in, the user's own id, too many unanswered requests, or
// the request failed.
export type ShareRequestResult =
    "sent" | "pending" | "accepted" | "unknown" | "self" | "limit" | "error"

const TABLE = "tracker_shares"
const REQUEST_RESULTS: readonly ShareRequestResult[] = [
    "sent",
    "pending",
    "accepted",
    "unknown",
    "self",
    "limit",
]
const EMPTY: readonly TrackerShare[] = []

let shares: readonly TrackerShare[] = EMPTY
// Whose shares those are: they stay while the page is hidden.
let sharesUser: string | null = null
let channel: RealtimeChannel | null = null
let watchedUser: string | null = null
// Each channel gets its own topic: Supabase hands back a channel of the same
// topic that is still closing, which never connects again.
let channelCount = 0
// Drops answers to loads made for another user or before a newer one.
let latestLoad = 0
let started = false
const listeners = new Set<() => void>()

const emit = () => {
    for (const listener of listeners) {
        listener()
    }
}

const ShareRowSchema = v.object({
    owner_id: v.string(),
    viewer_id: v.string(),
    status: v.picklist(["pending", "accepted"]),
    hidden: v.fallback(v.array(v.string()), []),
    offered: v.fallback(v.boolean(), false),
    requested_at: v.pipe(v.string(), v.transform(Date.parse), v.finite()),
    other_name: v.fallback(v.string(), "Discord user"),
    other_discord_id: v.fallback(v.nullable(v.string()), null),
})

// Null for a row this version of the site doesn't understand.
export const toTrackerShare = (
    row: unknown,
    userId: string,
): TrackerShare | null => {
    const parsed = parseOrNull(ShareRowSchema, row)

    if (parsed === null) {
        return null
    }

    return {
        ownerId: parsed.owner_id,
        viewerId: parsed.viewer_id,
        status: parsed.status,
        hidden: parsed.hidden,
        offered: parsed.offered,
        requestedAt: parsed.requested_at,
        name: parsed.other_name,
        discordId: parsed.other_discord_id,
        own: parsed.owner_id === userId,
    }
}

const getUserId = () => {
    const auth = readAuth()

    return auth.status === "signedIn" ? auth.userId : null
}

const load = async () => {
    const user = getUserId()
    const check = ++latestLoad

    if (user === null) {
        return
    }

    const { data, error } = await supabase.rpc("list_tracker_shares")

    if (error || check !== latestLoad || user !== getUserId()) {
        return
    }

    shares = data.flatMap((row) => {
        return toTrackerShare(row, user) ?? []
    })
    sharesUser = user
    emit()
}

const handleChange = () => {
    void load()
}

// One channel while signed in, anyone watches and the page is visible: a
// share changes for both sides, so it follows both columns. Reconnecting
// reloads, to catch up on anything missed.
const update = () => {
    const user = listeners.size > 0 && isPageVisible() ? getUserId() : null

    // Signed out or another account: the old shares never show.
    if (sharesUser !== null && sharesUser !== getUserId()) {
        shares = EMPTY
        sharesUser = null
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
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: TABLE,
                filter: `owner_id=eq.${user}`,
            },
            handleChange,
        )
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: TABLE,
                filter: `viewer_id=eq.${user}`,
            },
            handleChange,
        )
        .subscribe((status) => {
            if (status === "SUBSCRIBED") {
                void load()
            }
        })
}

export const readTrackerShares = () => {
    return shares
}

export const subscribeToTrackerShares = (onChange: () => void) => {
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

// Asks to see the characters of the member with this Discord id, with the
// user's own on offer (offer): accepting both ways then shows them to that
// member without asking again.
export const requestTrackerShare = async (
    discordId: string,
    offer = false,
): Promise<ShareRequestResult> => {
    const { data, error } = await supabase.rpc("request_tracker_share", {
        p_discord_id: discordId.trim(),
        p_offer: offer,
    })

    if (error) {
        return "error"
    }

    void load()

    return REQUEST_RESULTS.find((result) => result === data) ?? "error"
}

const finish = async (error: unknown) => {
    void load()

    return !error
}

// The owner lets this viewer see their characters. Both ways: the owner
// sees the viewer's too, at once if they were offered, else the viewer gets
// a request back.
export const acceptTrackerShare = async (viewerId: string, both = false) => {
    const { error } = await supabase.rpc("accept_tracker_share", {
        p_viewer: viewerId,
        p_both: both,
    })

    return finish(error)
}

// The user shares their characters with someone they already share with or
// asked, either way: no answer needed.
export const shareTrackerBack = async (otherId: string) => {
    const { error } = await supabase.rpc("share_tracker_back", {
        p_other: otherId,
    })

    return finish(error)
}

// The owner's characters this viewer doesn't see.
export const setTrackerShareHidden = async (
    viewerId: string,
    hidden: readonly string[],
) => {
    const user = getUserId()

    if (user === null) {
        return false
    }

    shares = shares.map((share) => {
        return share.own && share.viewerId === viewerId
            ? { ...share, hidden: [...hidden] }
            : share
    })
    emit()

    const { error } = await supabase
        .from(TABLE)
        .update({ hidden: [...hidden] })
        .eq("owner_id", user)
        .eq("viewer_id", viewerId)

    return finish(error)
}

// Either side ends a share: declining or taking back (owner), cancelling a
// request or no longer following (viewer).
export const endTrackerShare = async (ownerId: string, viewerId: string) => {
    const { error } = await supabase
        .from(TABLE)
        .delete()
        .eq("owner_id", ownerId)
        .eq("viewer_id", viewerId)

    return finish(error)
}
