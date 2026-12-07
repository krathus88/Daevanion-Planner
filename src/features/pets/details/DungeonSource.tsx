import { Flex, Text } from "@chakra-ui/react"
import type { PetDungeonMonsters } from "@pets/config/petDungeons"
import { DungeonSourceRow } from "./DungeonSourceRow"

type DungeonSourceProps = {
    entries: PetDungeonMonsters[]
    // A field pet: its soul monsters also spawn on the maps above.
    field: boolean
}

// The dungeons whose regular monsters drop a pet's soul.
export const DungeonSource = ({ entries, field }: DungeonSourceProps) => {
    return (
        <Flex flexDir="column" gap="2">
            <Text textStyle="hint">
                Its soul {field ? "also drops" : "drops"} from regular monsters
                in {entries.length === 1 ? "this dungeon" : "these dungeons"}:
            </Text>

            {entries.map((entry) => (
                <DungeonSourceRow
                    key={`${entry.dungeon}:${entry.mode}`}
                    entry={entry}
                />
            ))}
        </Flex>
    )
}
