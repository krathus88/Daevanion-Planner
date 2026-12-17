import { Button, Flex } from "@chakra-ui/react"
import { SharePerson } from "./SharePerson"
import {
    acceptTrackerShare,
    endTrackerShare,
    type TrackerShare,
} from "./trackerShares"

type ShareRequestRowProps = {
    share: TrackerShare
    // The same person's share the other way round (getReverseShare).
    reverse: TrackerShare | null
}

// Someone asking to see the user's characters: accept one way, or both
// ways (their characters too: at once if they offered them, else they get a
// request back), or decline.
export const ShareRequestRow = ({ share, reverse }: ShareRequestRowProps) => {
    const handleAccept = () => {
        void acceptTrackerShare(share.viewerId)
    }

    const handleAcceptBoth = () => {
        void acceptTrackerShare(share.viewerId, true)
    }

    const handleDecline = () => {
        void endTrackerShare(share.ownerId, share.viewerId)
    }

    const seesTheirs = reverse?.status === "accepted"

    return (
        <Flex flexWrap="wrap" alignItems="center" gap="2">
            <SharePerson
                share={share}
                note={
                    share.offered
                        ? "wants to see yours, shares theirs"
                        : "wants to see your characters"
                }
            />

            <Flex flexWrap="wrap" gap="2">
                {!seesTheirs && (
                    <Button
                        variant="secondary"
                        size="xs"
                        onClick={handleAcceptBoth}
                    >
                        {share.offered
                            ? "Accept both ways"
                            : "Accept & ask for theirs"}
                    </Button>
                )}

                <Button
                    variant={seesTheirs ? "secondary" : "ghost"}
                    size="xs"
                    onClick={handleAccept}
                >
                    {seesTheirs ? "Accept" : "Accept one way"}
                </Button>

                <Button variant="ghost" size="xs" onClick={handleDecline}>
                    Decline
                </Button>
            </Flex>
        </Flex>
    )
}
