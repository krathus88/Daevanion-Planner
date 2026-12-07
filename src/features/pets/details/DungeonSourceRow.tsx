import { Badge, Flex, Text } from "@chakra-ui/react"
import {
    DUNGEON_MODE_NAMES,
    type PetDungeonMonsters,
} from "@pets/config/petDungeons"

type DungeonSourceRowProps = {
    entry: PetDungeonMonsters
}

// "Draupnir  ~14 per run  [Conquest]", with its note below.
export const DungeonSourceRow = ({ entry }: DungeonSourceRowProps) => {
    return (
        <Flex flexDir="column" gap="0.5" fontSize="sm">
            <Flex alignItems="baseline" gap="2">
                <Text flex="1" truncate>
                    {entry.dungeon}{" "}
                    {entry.count && (
                        <Text as="span" color="app.subtle" fontSize="xs">
                            {entry.count} per run
                        </Text>
                    )}
                </Text>

                {entry.mode && (
                    <Badge size="xs" variant="subtle" colorPalette="purple">
                        {DUNGEON_MODE_NAMES[entry.mode]}
                    </Badge>
                )}
            </Flex>

            {entry.note && <Text textStyle="hint">{entry.note}</Text>}
        </Flex>
    )
}
