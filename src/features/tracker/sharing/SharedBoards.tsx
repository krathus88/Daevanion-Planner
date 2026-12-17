import { Text } from "@chakra-ui/react"
import { Section } from "@common/Section"
import type { ResetPeriods } from "@tracker/logic/resetPeriods"
import { SharedBoard } from "./SharedBoard"
import type { SharedTracker } from "./sharedTrackers"
import type { TrackerShare } from "./trackerShares"

type SharedBoardsProps = {
    // Accepted shares of others' characters, in the order asked.
    seeing: readonly TrackerShare[]
    trackers: readonly SharedTracker[]
    periods: ResetPeriods
}

// Below the user's own characters: a section per member who shares theirs.
export const SharedBoards = ({
    seeing,
    trackers,
    periods,
}: SharedBoardsProps) => {
    return seeing.map((share) => {
        const tracker = trackers.find((item) => {
            return item.ownerId === share.ownerId
        })

        return (
            <Section
                key={share.ownerId}
                title={`${share.name}'s characters`}
                defaultOpen
            >
                {tracker ? (
                    <SharedBoard
                        tracker={tracker}
                        periods={periods}
                        ownerName={share.name}
                    />
                ) : (
                    <Text textStyle="hint">Loading…</Text>
                )}
            </Section>
        )
    })
}
