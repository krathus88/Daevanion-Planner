import { LockedReasonContext } from "@account/companionLockedContext"
import { Text } from "@chakra-ui/react"
import { TrackerBoard } from "@tracker/cards/TrackerBoard"
import { ReadOnlyContext } from "@tracker/context/companionLocks"
import type { ResetPeriods } from "@tracker/logic/resetPeriods"
import { getSharedIgnored } from "@tracker/logic/sharedIgnored"
import { getTasks } from "@tracker/logic/trackerEdits"
import type { TrackerData } from "@tracker/types"
import type { SharedTracker } from "./sharedTrackers"

export type SharedIgnoredChangeHandler = (
    sharerId: string,
    sharerIgnored: TrackerData["ignored"],
    owner: string,
    taskId: string,
    ignored: boolean,
) => void

type SharedBoardProps = {
    tracker: SharedTracker
    periods: ResetPeriods
    ownerName: string
    // Page state, kept by the tabs around it.
    minimized: string[]
    goalsOpen: string[]
    // The user's own ignore choices on this member's characters.
    choices: TrackerData["sharedIgnored"][string] | undefined
    onMinimizedChange: (owners: readonly string[], minimized: boolean) => void
    onGoalsOpenChange: (owner: string, open: boolean) => void
    onIgnoredChange: SharedIgnoredChangeHandler
}

const ignoreChange = () => {}

// Another member's characters, read-only but for ignoring tasks, which the
// user does for themself: the member's own ignored tasks, then the user's
// choices on top.
export const SharedBoard = ({
    tracker,
    periods,
    ownerName,
    minimized,
    goalsOpen,
    choices,
    onMinimizedChange,
    onGoalsOpenChange,
    onIgnoredChange,
}: SharedBoardProps) => {
    const data = tracker.data

    const handleIgnoredChange = (
        owner: string,
        taskId: string,
        ignored: boolean,
    ) => {
        onIgnoredChange(tracker.ownerId, data.ignored, owner, taskId, ignored)
    }

    if (data.characters.length === 0) {
        return (
            <Text textStyle="hint">
                {ownerName} shares no characters with you right now.
            </Text>
        )
    }

    return (
        <ReadOnlyContext value>
            <LockedReasonContext value={`${ownerName}'s: view only`}>
                <TrackerBoard
                    characters={data.characters}
                    tasks={getTasks(data)}
                    counts={data.counts}
                    entries={data.entries}
                    energy={data.energy}
                    cubeKeys={data.cubeKeys}
                    seasonCoins={data.seasonCoins}
                    notes={data.notes}
                    membership={data.membership}
                    minimized={minimized}
                    goalsOpen={goalsOpen}
                    ignored={getSharedIgnored(data.ignored, choices)}
                    corridorHolds={data.corridorHolds}
                    corridorsLeft={data.corridorsLeft}
                    pityLeft={data.pityLeft}
                    companionUsed={false}
                    periods={periods}
                    gear={tracker.gear}
                    controls={false}
                    onCountChange={ignoreChange}
                    onEntriesChange={ignoreChange}
                    onEnergyChange={ignoreChange}
                    onCubeKeysChange={ignoreChange}
                    onSeasonCoinsChange={ignoreChange}
                    onNoteChange={ignoreChange}
                    onMinimizedChange={onMinimizedChange}
                    onIgnoredChange={handleIgnoredChange}
                    onGoalsOpenChange={onGoalsOpenChange}
                />
            </LockedReasonContext>
        </ReadOnlyContext>
    )
}
