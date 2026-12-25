import { CompanionNote } from "@account/CompanionNote"
import { ARENA_TASKS } from "@account/game/gameIds"
import { useCompanionUsed } from "@account/hooks/useCompanionFills"
import { findPlayingId } from "@account/game/playingCharacter"
import { useCompanionStatus } from "@account/hooks/useCompanionStatus"
import { Button, Container, Flex, Heading, Text } from "@chakra-ui/react"
import { useEffect, useState } from "react"
import { LuListChecks, LuUsers } from "react-icons/lu"
import { TrackerBoard } from "./cards/TrackerBoard"
import {
    ArenaUnknownContext,
    CompanionLocksContext,
} from "./context/companionLocks"
import { useGameGear } from "./hooks/useGameGear"
import { useSharedTrackers } from "./hooks/useSharedTrackers"
import { useTrackerShares } from "./hooks/useTrackerShares"
import { useNewGameCharacters } from "./hooks/useNewGameCharacters"
import { isArenaTaskUnknown } from "./logic/arenaWeeks"
import { useCompanionLocks } from "./hooks/useCompanionLocks"
import { useResetPeriods } from "./hooks/useResetPeriods"
import { useTrackerData } from "./hooks/useTrackerData"
import { getShareGroups } from "./logic/shareGroups"
import { getTaskSections } from "./logic/taskSections"
import { CharactersDialog } from "./manage/CharactersDialog"
import { TasksDialog } from "./manage/TasksDialog"
import { NewCharacterDialog } from "./NewCharacterDialog"
import { NoCharacters } from "./NoCharacters"
import { SharedBoards } from "./sharing/SharedBoards"
import { SharingButton } from "./sharing/SharingButton"
import { SharingDialog } from "./sharing/SharingDialog"

export const TrackerPage = () => {
    const periods = useResetPeriods()
    const companion = useCompanionStatus()
    const {
        characters,
        tasks,
        energy,
        cubeKeys,
        seasonCoins,
        arena,
        corridorHolds,
        corridorsLeft,
        pityLeft,
        declined,
        notes,
        membership,
        counts,
        entries,
        minimized,
        goalsOpen,
        ignored,
        usesStarterTasks,
        removedPresets,
        changeCount,
        confirmArena,
        addGameCharacter,
        declineCharacter,
        changeEntries,
        changeMinimized,
        changeMembership,
        changeEnergy,
        changeCubeKeys,
        changeSeasonCoins,
        changeNote,
        changeIgnored,
        sharedIgnored,
        changeSharedIgnored,
        changeGoalsOpen,
        createCharacter,
        changeCharacter,
        deleteCharacter,
        shiftCharacter,
        createTask,
        changeTask,
        deleteTask,
        shiftTask,
        restoreTasks,
        addPresetBack,
    } = useTrackerData()

    const locks = useCompanionLocks(characters, tasks, arena, periods.weekly)
    const companionUsed = useCompanionUsed()
    const newCharacters = useNewGameCharacters(characters, declined)
    const gear = useGameGear()
    const shares = useTrackerShares()
    const shareGroups = getShareGroups(shares)
    const sharedTrackers = useSharedTrackers(shareGroups.seeing.length > 0)
    const arenaUnknown = new Map(
        characters.map((character) => {
            const unknown = Object.keys(ARENA_TASKS).filter((taskId) => {
                return isArenaTaskUnknown(
                    arena[character.id],
                    periods.weekly,
                    taskId,
                )
            })

            return [character.id, new Set(unknown)] as const
        }),
    )
    const [charactersOpen, setCharactersOpen] = useState(false)
    const [tasksOpen, setTasksOpen] = useState(false)
    const [sharingOpen, setSharingOpen] = useState(false)

    useEffect(() => {
        document.title = "Daevanion - Tracker"
    }, [])

    const handleOpenCharacters = () => {
        setCharactersOpen(true)
    }

    const handleOpenTasks = () => {
        setTasksOpen(true)
    }

    const handleOpenSharing = () => {
        setSharingOpen(true)
    }

    const sections = getTaskSections(tasks)

    return (
        <Container as="main" py={{ base: "4", md: "6" }} maxW="8xl" flex="1">
            <Flex flexDir="column" gap="5">
                <Flex
                    flexWrap="wrap"
                    alignItems="flex-end"
                    justifyContent="space-between"
                    gap="3"
                >
                    <Flex flexDir="column" gap="1">
                        <Heading size="lg">Tracker</Heading>

                        <Text textStyle="hint">
                            Dailies and weeklies per character, and per server
                            for shared ones. Counts clear at the daily reset
                            (07:00 UTC), the weekly one (Wednesday 07:00 UTC) or
                            each Artifact Siege; one-off goals never clear.
                            Odyle Energy recharges every 3 hours.
                        </Text>
                    </Flex>

                    <Flex flexWrap="wrap" alignItems="center" gap="2">
                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={handleOpenCharacters}
                        >
                            <LuUsers />
                            Characters
                        </Button>

                        <Button
                            variant="secondary"
                            size="sm"
                            onClick={handleOpenTasks}
                        >
                            <LuListChecks />
                            Tasks
                        </Button>

                        <SharingButton
                            requestCount={shareGroups.requests.length}
                            onClick={handleOpenSharing}
                        />

                        <CompanionNote status={companion} />
                    </Flex>
                </Flex>

                {characters.length === 0 ? (
                    <NoCharacters onAdd={handleOpenCharacters} />
                ) : (
                    <CompanionLocksContext value={locks}>
                        <ArenaUnknownContext
                            value={{
                                tasks: arenaUnknown,
                                onConfirm: confirmArena,
                            }}
                        >
                            <TrackerBoard
                                characters={characters}
                                tasks={tasks}
                                counts={counts}
                                energy={energy}
                                cubeKeys={cubeKeys}
                                seasonCoins={seasonCoins}
                                notes={notes}
                                membership={membership}
                                entries={entries}
                                minimized={minimized}
                                goalsOpen={goalsOpen}
                                ignored={ignored}
                                corridorHolds={corridorHolds}
                                corridorsLeft={corridorsLeft}
                                pityLeft={pityLeft}
                                companionUsed={companionUsed}
                                periods={periods}
                                playingId={findPlayingId(companion, characters)}
                                gear={gear}
                                onCountChange={changeCount}
                                onEntriesChange={changeEntries}
                                onEnergyChange={changeEnergy}
                                onCubeKeysChange={changeCubeKeys}
                                onSeasonCoinsChange={changeSeasonCoins}
                                onNoteChange={changeNote}
                                onMinimizedChange={changeMinimized}
                                onIgnoredChange={changeIgnored}
                                onGoalsOpenChange={changeGoalsOpen}
                            />
                        </ArenaUnknownContext>
                    </CompanionLocksContext>
                )}

                <SharedBoards
                    seeing={shareGroups.seeing}
                    trackers={sharedTrackers}
                    periods={periods}
                    ignored={sharedIgnored}
                    onIgnoredChange={changeSharedIgnored}
                />
            </Flex>

            <NewCharacterDialog
                characters={newCharacters}
                onAdd={addGameCharacter}
                onDecline={declineCharacter}
            />

            <CharactersDialog
                characters={characters}
                membership={membership}
                open={charactersOpen}
                onOpenChange={setCharactersOpen}
                onCreate={createCharacter}
                onChange={changeCharacter}
                onDelete={deleteCharacter}
                onMove={shiftCharacter}
                onMembershipChange={changeMembership}
            />

            <SharingDialog
                characters={characters}
                open={sharingOpen}
                onOpenChange={setSharingOpen}
            />

            <TasksDialog
                sections={sections}
                open={tasksOpen}
                usesStarterTasks={usesStarterTasks}
                removedPresets={removedPresets}
                onOpenChange={setTasksOpen}
                onCreate={createTask}
                onChange={changeTask}
                onDelete={deleteTask}
                onMove={shiftTask}
                onRestore={restoreTasks}
                onPresetRestore={addPresetBack}
            />
        </Container>
    )
}
