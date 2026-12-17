import { LockedReasonContext } from "@account/companionLockedContext"
import { Text } from "@chakra-ui/react"
import { TrackerBoard } from "@tracker/cards/TrackerBoard"
import { ReadOnlyContext } from "@tracker/context/companionLocks"
import type { ResetPeriods } from "@tracker/logic/resetPeriods"
import { getTasks } from "@tracker/logic/trackerEdits"
import { useState } from "react"
import type { SharedTracker } from "./sharedTrackers"

type SharedBoardProps = {
    tracker: SharedTracker
    periods: ResetPeriods
    ownerName: string
}

const ignoreChange = () => {}

// Another member's characters, read-only. Minimizing a card or opening a
// One-off box stays on this page, unsaved.
export const SharedBoard = ({
    tracker,
    periods,
    ownerName,
}: SharedBoardProps) => {
    const [minimized, setMinimized] = useState<string[]>([])
    const [goalsOpen, setGoalsOpen] = useState<string[]>([])

    const handleMinimizedChange = (
        owners: readonly string[],
        next: boolean,
    ) => {
        setMinimized((current) => {
            const others = current.filter((owner) => !owners.includes(owner))

            return next ? [...others, ...owners] : others
        })
    }

    const handleGoalsOpenChange = (owner: string, open: boolean) => {
        setGoalsOpen((current) => {
            const others = current.filter((item) => item !== owner)

            return open ? [...others, owner] : others
        })
    }

    const data = tracker.data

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
                    ignored={data.ignored}
                    corridorHolds={data.corridorHolds}
                    corridorsLeft={data.corridorsLeft}
                    companionUsed={false}
                    periods={periods}
                    gear={tracker.gear}
                    countdowns={false}
                    onCountChange={ignoreChange}
                    onEntriesChange={ignoreChange}
                    onEnergyChange={ignoreChange}
                    onCubeKeysChange={ignoreChange}
                    onSeasonCoinsChange={ignoreChange}
                    onNoteChange={ignoreChange}
                    onMinimizedChange={handleMinimizedChange}
                    onIgnoredChange={ignoreChange}
                    onGoalsOpenChange={handleGoalsOpenChange}
                />
            </LockedReasonContext>
        </ReadOnlyContext>
    )
}
