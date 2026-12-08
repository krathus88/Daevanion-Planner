import { Box, Button, Flex } from "@chakra-ui/react"
import { IconImage } from "@common/IconImage"
import { WholeNumberInput } from "@common/WholeNumberInput"
import { Tooltip } from "@ui/tooltip"
import { useState, type ChangeEvent } from "react"
import { CompanionLocked } from "@account/CompanionLocked"

type InventoryCountRowProps = {
    icon: string
    // The item's name, plural: the icon's tooltip and the field's label.
    name: string
    // Missing until set by hand or by the companion app.
    count?: number
    ownerLabel: string
    // Filled by the companion app: no edits.
    locked?: boolean
    onChange: (count: number) => void
}

// Beside Odyle Energy: how many of an item (Hidden Cube keys, Season Coins)
// the character holds, as the item's icon and the count. Clicking the count
// edits it until focus leaves the field.
export const InventoryCountRow = ({
    icon,
    name,
    count,
    ownerLabel,
    locked = false,
    onChange,
}: InventoryCountRowProps) => {
    const [editing, setEditing] = useState(false)

    const handleEdit = () => {
        setEditing(true)
    }

    const handleBlur = () => {
        setEditing(false)
    }

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        onChange(Number(event.target.value || "0"))
    }

    const label = `${name}, ${ownerLabel}`

    return (
        <Flex alignItems="center">
            <Tooltip content={name} openDelay={300}>
                <Box flexShrink="0">
                    <IconImage icon={icon} />
                </Box>
            </Tooltip>

            {editing ? (
                <WholeNumberInput
                    size="xs"
                    h="6"
                    w="16"
                    px="1"
                    textAlign="center"
                    value={String(count ?? 0)}
                    autoFocus
                    aria-label={label}
                    onChange={handleChange}
                    onBlur={handleBlur}
                />
            ) : (
                <CompanionLocked locked={locked}>
                    <Tooltip content="Click to edit" openDelay={300}>
                        {/* Block level, so the companion lock's wrapper has
                        no line box to drop it below the icon's center. */}
                        <Button
                            display="flex"
                            variant="ghost"
                            size="xs"
                            h="6"
                            minW="0"
                            px="1"
                            color={count === undefined ? "app.muted" : "app.fg"}
                            fontSize="sm"
                            fontWeight="normal"
                            aria-label={`${label}: ${count ?? "not set"}, edit`}
                            onClick={handleEdit}
                        >
                            {count?.toLocaleString("en-US") ?? "—"}
                        </Button>
                    </Tooltip>
                </CompanionLocked>
            )}
        </Flex>
    )
}
