import { Flex, Icon, IconButton, Popover, Portal, Text } from "@chakra-ui/react"
import { PET_MAP_IDS } from "@pets/config/petMaps"
import {
    OTHER_SHOP_SOURCE_IDS,
    type ShopSourceId,
} from "@pets/config/shopSources"
import { LuSettings } from "react-icons/lu"
import { HideLevelToggleList } from "./HideLevelToggleList"
import { ShowSourceToggleList } from "./ShowSourceToggleList"

type ListOptionsProps = {
    hiddenLevels: number[]
    shownSources: ShopSourceId[]
    // Pets per source among those the other filters leave.
    sourceCounts: Record<ShopSourceId, number>
    onLevelHiddenChange: (level: number, hidden: boolean) => void
    onSourceShownChange: (source: ShopSourceId, shown: boolean) => void
}

// Gear menu for the pet list, like the companion's shop panel filters:
// "Hide" picks any Pet Insight levels to hide, "Show only" any places a pet
// can be had.
export const ListOptions = ({
    hiddenLevels,
    shownSources,
    sourceCounts,
    onLevelHiddenChange,
    onSourceShownChange,
}: ListOptionsProps) => {
    const active = hiddenLevels.length > 0 || shownSources.length > 0

    return (
        <Popover.Root positioning={{ placement: "bottom-start" }}>
            <Popover.Trigger asChild>
                <IconButton
                    minW="6"
                    h="6"
                    variant="ghost"
                    size="xs"
                    color={active ? "app.accent" : "app.muted"}
                    aria-label="List options"
                >
                    <Icon boxSize="4">
                        <LuSettings />
                    </Icon>
                </IconButton>
            </Popover.Trigger>

            <Portal>
                <Popover.Positioner zIndex="popover">
                    <Popover.Content w={{ base: "xs", md: "lg" }}>
                        <Popover.Body p="3">
                            <Flex flexDir="column" gap="4">
                                <Flex flexDir="column" gap="2">
                                    <Flex
                                        flexWrap="wrap"
                                        alignItems="baseline"
                                        columnGap="2"
                                    >
                                        <Text
                                            fontSize="sm"
                                            fontWeight="semibold"
                                        >
                                            Hide Insight levels
                                        </Text>

                                        <Text textStyle="hint">
                                            Locked pets always show
                                        </Text>
                                    </Flex>

                                    <Flex
                                        gap="1.5"
                                        role="group"
                                        aria-label="Hide pets at these Insight levels"
                                    >
                                        <HideLevelToggleList
                                            hiddenLevels={hiddenLevels}
                                            onChange={onLevelHiddenChange}
                                        />
                                    </Flex>
                                </Flex>

                                <Flex flexDir="column" gap="2">
                                    <Flex
                                        flexWrap="wrap"
                                        alignItems="baseline"
                                        columnGap="2"
                                    >
                                        <Text
                                            fontSize="sm"
                                            fontWeight="semibold"
                                        >
                                            Show only pets from
                                        </Text>

                                        <Text textStyle="hint">
                                            Any picked; none shows all
                                        </Text>
                                    </Flex>

                                    {/* Maps on one row, the rest on the
                                        next; narrow screens wrap. */}
                                    <Flex
                                        flexDir="column"
                                        gap="1.5"
                                        role="group"
                                        aria-label="Show only pets from these sources"
                                    >
                                        <Flex flexWrap="wrap" gap="1.5">
                                            <ShowSourceToggleList
                                                sources={PET_MAP_IDS}
                                                shownSources={shownSources}
                                                counts={sourceCounts}
                                                onChange={onSourceShownChange}
                                            />
                                        </Flex>

                                        <Flex flexWrap="wrap" gap="1.5">
                                            <ShowSourceToggleList
                                                sources={OTHER_SHOP_SOURCE_IDS}
                                                shownSources={shownSources}
                                                counts={sourceCounts}
                                                onChange={onSourceShownChange}
                                            />
                                        </Flex>
                                    </Flex>
                                </Flex>
                            </Flex>
                        </Popover.Body>
                    </Popover.Content>
                </Popover.Positioner>
            </Portal>
        </Popover.Root>
    )
}
