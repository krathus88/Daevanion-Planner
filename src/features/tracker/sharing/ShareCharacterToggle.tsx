import { Checkbox, Image } from "@chakra-ui/react"
import { CLASS_ICONS } from "@config/classPresets/classInfo"
import { getCharacterName } from "@tracker/logic/characterName"
import type { TrackerCharacter } from "@tracker/types"

type ShareCharacterToggleProps = {
    character: TrackerCharacter
    shown: boolean
    onChange: (characterId: string, shown: boolean) => void
}

// Whether one viewer sees one of the user's characters (in that viewer's
// row, so the character's name is the label).
export const ShareCharacterToggle = ({
    character,
    shown,
    onChange,
}: ShareCharacterToggleProps) => {
    const handleCheckedChange = (details: Checkbox.CheckedChangeDetails) => {
        onChange(character.id, details.checked === true)
    }

    const name = getCharacterName(character)

    return (
        <Checkbox.Root
            size="sm"
            checked={shown}
            onCheckedChange={handleCheckedChange}
        >
            <Checkbox.HiddenInput />

            <Checkbox.Control />

            <Checkbox.Label display="flex" alignItems="center" gap="1">
                <Image
                    src={CLASS_ICONS[character.classId]}
                    boxSize="4"
                    objectFit="contain"
                    alt=""
                    aria-hidden="true"
                />
                {name}
            </Checkbox.Label>
        </Checkbox.Root>
    )
}
