import { applyToTracker } from "@account/game/applyToTracker"
import { parseGameSnapshot } from "@account/game/gameSnapshot"
import type { TrackerData } from "@tracker/types"

// The owner's companion uploads raw game data; their own site turns it into
// tracker counts, but only while it's open. So a view also carries the shown
// characters' game rows newer than the owner's saved tracker, cut down to what
// the tracker reads and in the order to apply them (build_tracker_view in the
// database), and the viewer's site applies them the same way.
export const applySharedGame = (data: TrackerData, game: unknown) => {
    let next = data

    for (const row of Array.isArray(game) ? game : []) {
        const snapshot = parseGameSnapshot(row)

        if (snapshot !== null) {
            next = applyToTracker(next, snapshot)
        }
    }

    return next
}
