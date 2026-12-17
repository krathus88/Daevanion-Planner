import { Button, Flex } from "@chakra-ui/react"
import { ConfirmButton } from "@common/ConfirmButton"
import { SharePerson } from "./SharePerson"
import {
    endTrackerShare,
    shareTrackerBack,
    type TrackerShare,
} from "./trackerShares"

type ShareOwnerRowProps = {
    share: TrackerShare
    // The same person's share the other way round (getReverseShare).
    reverse: TrackerShare | null
}

// Someone whose characters the user sees, or asked to see; sharing the
// user's back needs no answer from them.
export const ShareOwnerRow = ({ share, reverse }: ShareOwnerRowProps) => {
    const handleEnd = () => {
        void endTrackerShare(share.ownerId, share.viewerId)
    }

    const handleShareBack = () => {
        void shareTrackerBack(share.ownerId)
    }

    const sharesBack = reverse?.status === "accepted"

    if (share.status === "pending") {
        return (
            <Flex alignItems="center" gap="2">
                <SharePerson
                    share={share}
                    note={
                        share.offered
                            ? "waiting for their answer · yours on offer"
                            : "waiting for their answer"
                    }
                />

                <Button variant="ghost" size="xs" onClick={handleEnd}>
                    Cancel
                </Button>
            </Flex>
        )
    }

    return (
        <Flex alignItems="center" gap="2">
            <SharePerson
                share={share}
                note={sharesBack ? "both ways" : undefined}
            />

            {!sharesBack && (
                <Button variant="ghost" size="xs" onClick={handleShareBack}>
                    Share mine back
                </Button>
            )}

            <ConfirmButton
                variant="ghost"
                size="xs"
                confirmLabel="Stop seeing"
                onConfirm={handleEnd}
            >
                Remove
            </ConfirmButton>
        </Flex>
    )
}
