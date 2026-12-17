import { Clipboard, Flex, IconButton, Text } from "@chakra-ui/react"
import { LuCheck, LuCopy } from "react-icons/lu"

type OwnDiscordIdProps = {
    discordId: string
}

// The id others ask to see the user's characters by, ready to copy.
export const OwnDiscordId = ({ discordId }: OwnDiscordIdProps) => {
    return (
        <Flex flexWrap="wrap" alignItems="center" gap="2">
            <Text textStyle="hint">Your Discord id:</Text>

            <Text fontSize="sm" fontVariantNumeric="tabular-nums">
                {discordId}
            </Text>

            <Clipboard.Root value={discordId}>
                <Clipboard.Trigger asChild>
                    <IconButton
                        variant="ghost"
                        size="2xs"
                        aria-label="Copy your Discord id"
                    >
                        <Clipboard.Indicator copied={<LuCheck />}>
                            <LuCopy />
                        </Clipboard.Indicator>
                    </IconButton>
                </Clipboard.Trigger>
            </Clipboard.Root>
        </Flex>
    )
}
