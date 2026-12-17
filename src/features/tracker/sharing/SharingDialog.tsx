import { useAuth } from "@account/hooks/useAuth"
import { CloseButton, Dialog, Flex, Portal, Text } from "@chakra-ui/react"
import { useTrackerShares } from "@tracker/hooks/useTrackerShares"
import { getReverseShare, getShareGroups } from "@tracker/logic/shareGroups"
import type { TrackerCharacter } from "@tracker/types"
import { OwnDiscordId } from "./OwnDiscordId"
import { ShareGroup } from "./ShareGroup"
import { ShareOwnerRow } from "./ShareOwnerRow"
import { ShareRequestForm } from "./ShareRequestForm"
import { ShareRequestRow } from "./ShareRequestRow"
import { ShareViewerRow } from "./ShareViewerRow"
import { SharingSignIn } from "./SharingSignIn"

type SharingDialogProps = {
    // The user's own characters, to pick which each viewer sees.
    characters: readonly TrackerCharacter[]
    open: boolean
    onOpenChange: (open: boolean) => void
}

// Seeing other members' characters and sharing the user's: requests to
// answer, asking by Discord id, and who sees which of the user's characters.
export const SharingDialog = ({
    characters,
    open,
    onOpenChange,
}: SharingDialogProps) => {
    const auth = useAuth()
    const shares = useTrackerShares()

    const handleOpenChange = (details: Dialog.OpenChangeDetails) => {
        onOpenChange(details.open)
    }

    const groups = getShareGroups(shares)
    const asked = [...groups.seeing, ...groups.sent]

    return (
        <Dialog.Root
            size="lg"
            open={open}
            scrollBehavior="inside"
            onOpenChange={handleOpenChange}
        >
            <Portal>
                <Dialog.Backdrop />

                <Dialog.Positioner>
                    <Dialog.Content bg="app.panel">
                        <Dialog.Header>
                            <Dialog.Title>Sharing</Dialog.Title>
                        </Dialog.Header>

                        <Dialog.Body>
                            {auth.status === "signedOut" && <SharingSignIn />}

                            {auth.status === "signedIn" && (
                                <Flex flexDir="column" gap="6">
                                    {groups.requests.length > 0 && (
                                        <ShareGroup title="Requests">
                                            {groups.requests.map((share) => (
                                                <ShareRequestRow
                                                    key={share.viewerId}
                                                    share={share}
                                                    reverse={getReverseShare(
                                                        shares,
                                                        share,
                                                    )}
                                                />
                                            ))}
                                        </ShareGroup>
                                    )}

                                    <ShareGroup
                                        title="See someone's characters"
                                        hint="Ask by their Discord id (in Discord, turn on Developer Mode, then right-click their name and Copy User ID). Their characters show below yours once they accept. Share mine back lets them see yours too, no answer needed."
                                    >
                                        <ShareRequestForm />

                                        {asked.map((share) => (
                                            <ShareOwnerRow
                                                key={share.ownerId}
                                                share={share}
                                                reverse={getReverseShare(
                                                    shares,
                                                    share,
                                                )}
                                            />
                                        ))}
                                    </ShareGroup>

                                    <ShareGroup
                                        title="Who sees yours"
                                        hint="Whoever you accept sees all your characters, read-only; untick one to hide it from that person. Notes stay private."
                                    >
                                        {auth.discordId && (
                                            <OwnDiscordId
                                                discordId={auth.discordId}
                                            />
                                        )}

                                        {groups.viewers.map((share) => (
                                            <ShareViewerRow
                                                key={share.viewerId}
                                                share={share}
                                                characters={characters}
                                                reverse={getReverseShare(
                                                    shares,
                                                    share,
                                                )}
                                            />
                                        ))}

                                        {groups.viewers.length === 0 && (
                                            <Text textStyle="hint">
                                                Nobody sees them yet.
                                            </Text>
                                        )}
                                    </ShareGroup>
                                </Flex>
                            )}
                        </Dialog.Body>

                        <Dialog.CloseTrigger asChild>
                            <CloseButton size="sm" />
                        </Dialog.CloseTrigger>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    )
}
