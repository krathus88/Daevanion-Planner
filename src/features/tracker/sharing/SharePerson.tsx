import { Flex, Text } from "@chakra-ui/react"
import type { TrackerShare } from "./trackerShares"

type SharePersonProps = {
    share: TrackerShare
    note?: string
}

// The other person in a share: their Discord name, then their id (names
// aren't unique) and an optional note.
export const SharePerson = ({ share, note }: SharePersonProps) => {
    return (
        <Flex minW="0" flex="1" flexDir="column">
            <Text fontSize="sm" fontWeight="semibold" truncate>
                {share.name}
            </Text>

            <Text textStyle="caption" truncate>
                {[share.discordId, note].filter(Boolean).join(" · ")}
            </Text>
        </Flex>
    )
}
