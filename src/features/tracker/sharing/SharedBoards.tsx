import { Tabs, Text, type TabsValueChangeDetails } from "@chakra-ui/react"
import { Section } from "@common/Section"
import { MinimizeAllButton } from "@tracker/cards/MinimizeAllButton"
import type { ResetPeriods } from "@tracker/logic/resetPeriods"
import { setListed } from "@tracker/logic/shareGroups"
import { getBoardOwners } from "@tracker/logic/trackerCards"
import { getTasks } from "@tracker/logic/trackerEdits"
import type { TrackerData } from "@tracker/types"
import { useState } from "react"
import { SharedBoard, type SharedIgnoredChangeHandler } from "./SharedBoard"
import type { SharedTracker } from "./sharedTrackers"
import type { TrackerShare } from "./trackerShares"

type SharedBoardsProps = {
    // Accepted shares of others' characters, in the order asked.
    seeing: readonly TrackerShare[]
    trackers: readonly SharedTracker[]
    periods: ResetPeriods
    ignored: TrackerData["sharedIgnored"]
    onIgnoredChange: SharedIgnoredChangeHandler
}

// Below the user's own characters: one section with a tab per member who
// shares theirs, Minimize all on its title line. The open tab, minimized
// cards and open One-off boxes are page state, unsaved.
export const SharedBoards = ({
    seeing,
    trackers,
    periods,
    ignored,
    onIgnoredChange,
}: SharedBoardsProps) => {
    const [open, setOpen] = useState(true)
    const [selected, setSelected] = useState<string | null>(null)
    // By sharer's user id.
    const [minimized, setMinimized] = useState<Record<string, string[]>>({})
    const [goalsOpen, setGoalsOpen] = useState<Record<string, string[]>>({})

    const current =
        seeing.find((share) => share.ownerId === selected) ?? seeing[0]

    if (current === undefined) {
        return null
    }

    const sharerId = current.ownerId
    const tracker = trackers.find((item) => item.ownerId === sharerId)
    const owners = tracker
        ? getBoardOwners(tracker.data.characters, getTasks(tracker.data))
        : []
    const shownMinimized = minimized[sharerId] ?? []
    const allMinimized =
        owners.length > 0 &&
        owners.every((owner) => shownMinimized.includes(owner))

    const handleTabChange = (details: TabsValueChangeDetails) => {
        setSelected(details.value)
    }

    const handleMinimizedChange = (
        changed: readonly string[],
        next: boolean,
    ) => {
        setMinimized((all) => {
            return {
                ...all,
                [sharerId]: setListed(all[sharerId] ?? [], changed, next),
            }
        })
    }

    const handleGoalsOpenChange = (owner: string, next: boolean) => {
        setGoalsOpen((all) => {
            return {
                ...all,
                [sharerId]: setListed(all[sharerId] ?? [], [owner], next),
            }
        })
    }

    const handleToggleAll = () => {
        handleMinimizedChange(owners, !allMinimized)
    }

    return (
        <Section
            title="Shared with you"
            open={open}
            action={
                open &&
                owners.length > 0 && (
                    <MinimizeAllButton
                        allMinimized={allMinimized}
                        onClick={handleToggleAll}
                    />
                )
            }
            onOpenChange={setOpen}
        >
            <Tabs.Root
                value={sharerId}
                variant="line"
                lazyMount
                unmountOnExit
                onValueChange={handleTabChange}
            >
                <Tabs.List overflowX="auto" overflowY="hidden">
                    {seeing.map((share) => (
                        <Tabs.Trigger key={share.ownerId} value={share.ownerId}>
                            {share.name}
                        </Tabs.Trigger>
                    ))}
                </Tabs.List>

                {seeing.map((share) => (
                    <Tabs.Content
                        key={share.ownerId}
                        value={share.ownerId}
                        pt="4"
                    >
                        {tracker && share.ownerId === sharerId ? (
                            <SharedBoard
                                tracker={tracker}
                                periods={periods}
                                ownerName={share.name}
                                minimized={shownMinimized}
                                goalsOpen={goalsOpen[sharerId] ?? []}
                                choices={ignored[sharerId]}
                                onMinimizedChange={handleMinimizedChange}
                                onGoalsOpenChange={handleGoalsOpenChange}
                                onIgnoredChange={onIgnoredChange}
                            />
                        ) : (
                            <Text textStyle="hint">Loading…</Text>
                        )}
                    </Tabs.Content>
                ))}
            </Tabs.Root>
        </Section>
    )
}
