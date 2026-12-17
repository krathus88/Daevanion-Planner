import { Button, Flex } from "@chakra-ui/react"
import { ConfirmButton } from "@common/ConfirmButton"
import { setCharacterHidden } from "@tracker/logic/shareGroups"
import type { TrackerCharacter } from "@tracker/types"
import { ShareCharacterToggle } from "./ShareCharacterToggle"
import { SharePerson } from "./SharePerson"
import {
    endTrackerShare,
    requestTrackerShare,
    setTrackerShareHidden,
    type TrackerShare,
} from "./trackerShares"

type ShareViewerRowProps = {
    share: TrackerShare
    characters: readonly TrackerCharacter[]
    // The same person's share the other way round (getReverseShare).
    reverse: TrackerShare | null
}

// Someone who sees the user's characters: which ones, asking for theirs
// back, and taking it back.
export const ShareViewerRow = ({
    share,
    characters,
    reverse,
}: ShareViewerRowProps) => {
    const handleShownChange = (characterId: string, shown: boolean) => {
        const hidden = setCharacterHidden(
            share.hidden,
            characters.map((character) => character.id),
            characterId,
            !shown,
        )

        void setTrackerShareHidden(share.viewerId, hidden)
    }

    const handleAskBack = () => {
        if (share.discordId !== null) {
            void requestTrackerShare(share.discordId)
        }
    }

    const handleStop = () => {
        void endTrackerShare(share.ownerId, share.viewerId)
    }

    const shownCount = characters.filter((character) => {
        return !share.hidden.includes(character.id)
    }).length
    const back =
        reverse?.status === "accepted"
            ? " · both ways"
            : reverse
              ? " · you asked for theirs"
              : ""

    return (
        <Flex p="2" flexDir="column" gap="2" bg="app.subcard" borderRadius="md">
            <Flex alignItems="center" gap="2">
                <SharePerson
                    share={share}
                    note={`sees ${shownCount} of ${characters.length}${back}`}
                />

                {reverse === null && share.discordId !== null && (
                    <Button variant="ghost" size="xs" onClick={handleAskBack}>
                        Ask for theirs
                    </Button>
                )}

                <ConfirmButton
                    variant="ghost"
                    size="xs"
                    confirmLabel="Stop sharing"
                    onConfirm={handleStop}
                >
                    Remove
                </ConfirmButton>
            </Flex>

            {characters.length > 0 && (
                <Flex flexWrap="wrap" columnGap="4" rowGap="1.5">
                    {characters.map((character) => (
                        <ShareCharacterToggle
                            key={character.id}
                            character={character}
                            shown={!share.hidden.includes(character.id)}
                            onChange={handleShownChange}
                        />
                    ))}
                </Flex>
            )}
        </Flex>
    )
}
