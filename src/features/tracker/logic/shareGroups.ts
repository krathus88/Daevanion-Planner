import type { TrackerShare } from "@tracker/sharing/trackerShares"

export type ShareGroups = {
    // Others asking to see the user's characters, to accept or decline.
    requests: TrackerShare[]
    // Others who see the user's characters.
    viewers: TrackerShare[]
    // Others whose characters the user sees.
    seeing: TrackerShare[]
    // The user's own requests, not answered yet.
    sent: TrackerShare[]
}

export const getShareGroups = (
    shares: readonly TrackerShare[],
): ShareGroups => {
    const groups: ShareGroups = {
        requests: [],
        viewers: [],
        seeing: [],
        sent: [],
    }

    for (const share of shares) {
        const accepted = share.status === "accepted"

        if (share.own && accepted) {
            groups.viewers.push(share)
        } else if (share.own) {
            groups.requests.push(share)
        } else if (accepted) {
            groups.seeing.push(share)
        } else {
            groups.sent.push(share)
        }
    }

    return groups
}

// How many others wait for the user's answer.
export const countShareRequests = (shares: readonly TrackerShare[]) => {
    let count = 0

    for (const share of shares) {
        if (share.own && share.status === "pending") {
            count++
        }
    }

    return count
}

// The hidden list once a character is shown or hidden, keeping only
// characters the user still has (removed ones would pile up).
export const setCharacterHidden = (
    hidden: readonly string[],
    characterIds: readonly string[],
    characterId: string,
    hide: boolean,
) => {
    const next: string[] = []

    for (const id of characterIds) {
        const isHidden = id === characterId ? hide : hidden.includes(id)

        if (isHidden) {
            next.push(id)
        }
    }

    return next
}

// Discord user ids (snowflakes) are 17 to 20 digits.
export const isDiscordId = (text: string) => {
    return /^\d{17,20}$/.test(text.trim())
}

// The same two people's share the other way round (the user sees or asked
// for the characters of someone who sees or asked for theirs), if any.
export const getReverseShare = (
    shares: readonly TrackerShare[],
    share: TrackerShare,
) => {
    const other = share.own ? share.viewerId : share.ownerId

    return (
        shares.find((item) => {
            return item.own
                ? !share.own && item.viewerId === other
                : share.own && item.ownerId === other
        }) ?? null
    )
}

// A shared board's minimized cards or open One-off boxes (page state, by
// owner) with these owners added or taken out.
export const setListed = (
    list: readonly string[],
    owners: readonly string[],
    listed: boolean,
) => {
    const others = list.filter((owner) => !owners.includes(owner))

    return listed ? [...others, ...owners] : others
}
