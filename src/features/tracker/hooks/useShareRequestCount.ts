import { countShareRequests } from "@tracker/logic/shareGroups"
import { useTrackerShares } from "./useTrackerShares"

// How many others wait for the user to let them see their characters.
export const useShareRequestCount = () => {
    const shares = useTrackerShares()

    return countShareRequests(shares)
}
