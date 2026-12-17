import {
    readSharedTrackers,
    subscribeToSharedTrackers,
    type SharedTracker,
} from "@tracker/sharing/sharedTrackers"
import { useSyncExternalStore } from "react"

const subscribeToNothing = () => {
    return () => {}
}

const NONE: readonly SharedTracker[] = []

const readNothing = () => {
    return NONE
}

// The trackers others share with the user, kept live while the page is
// visible; only watched while the user sees anyone's.
export const useSharedTrackers = (watching: boolean) => {
    return useSyncExternalStore(
        watching ? subscribeToSharedTrackers : subscribeToNothing,
        watching ? readSharedTrackers : readNothing,
    )
}
