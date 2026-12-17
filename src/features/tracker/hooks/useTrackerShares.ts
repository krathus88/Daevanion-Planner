import {
    readTrackerShares,
    subscribeToTrackerShares,
} from "@tracker/sharing/trackerShares"
import { useSyncExternalStore } from "react"

// The user's tracker shares, both ways, kept live while the page is
// visible (none while signed out).
export const useTrackerShares = () => {
    return useSyncExternalStore(subscribeToTrackerShares, readTrackerShares)
}
