import { Flex, Text } from "@chakra-ui/react"
import { Card } from "@common/Card"
import { SearchField } from "@common/SearchField"
import type { PetCategoryId } from "@pets/config/petCategories"
import type { ShopSourceId } from "@pets/config/shopSources"
import type { Pet, PetAtlas } from "@pets/data/petAtlas"
import { ImportDialog } from "@pets/importer/ImportDialog"
import { LevelBadgeList } from "@pets/LevelBadgeList"
import { getShopSourceName } from "@pets/logic/shopFilters"
import { ShopCheckDialog } from "@pets/shop/ShopCheckDialog"
import { CategoryFilter } from "./CategoryFilter"
import { ListOptions } from "./ListOptions"
import { MinimizeListButton } from "./MinimizeListButton"
import { PetList } from "./PetList"

type PetFinderProps = {
    atlas: PetAtlas
    pets: Pet[]
    levels: Record<string, number>
    souls: Record<string, number>
    query: string
    category: PetCategoryId | null
    hiddenLevels: number[]
    shownSources: ShopSourceId[]
    sourceCounts: Record<ShopSourceId, number>
    selectedPetId?: number
    onQueryChange: (query: string) => void
    onCategoryChange: (category: PetCategoryId | null) => void
    onLevelHiddenChange: (level: number, hidden: boolean) => void
    onSourceShownChange: (source: ShopSourceId, shown: boolean) => void
    onPetSelect: (petId: number) => void
    onLevelChange: (petId: number, level: number) => void
    onMinimize: () => void
}

export const PetFinder = ({
    atlas,
    pets,
    levels,
    souls,
    query,
    category,
    hiddenLevels,
    shownSources,
    sourceCounts,
    selectedPetId,
    onQueryChange,
    onCategoryChange,
    onLevelHiddenChange,
    onSourceShownChange,
    onPetSelect,
    onLevelChange,
    onMinimize,
}: PetFinderProps) => {
    const sourceNames = shownSources.map(getShopSourceName).join(", ")

    return (
        <Card
            pos={{ lg: "sticky" }}
            top={{ lg: "20" }}
            w={{ base: "full", lg: "petList" }}
            maxH={{ base: "lg", lg: "sidebarMaxH" }}
        >
            {/* The button may stick into the card's padding, so the row is
                only as tall as its title. */}
            <Flex my="-1" alignItems="center" gap="2">
                <Text flex="1" textStyle="label">
                    Pet list
                </Text>

                <MinimizeListButton onClick={onMinimize} />
            </Flex>

            <Flex alignItems="center" gap="1">
                <SearchField
                    value={query}
                    placeholder="Search a pet or monster"
                    label="Search pets"
                    onChange={onQueryChange}
                />

                <ImportDialog atlas={atlas} />

                <ShopCheckDialog atlas={atlas} />

                <ListOptions
                    hiddenLevels={hiddenLevels}
                    shownSources={shownSources}
                    sourceCounts={sourceCounts}
                    onLevelHiddenChange={onLevelHiddenChange}
                    onSourceShownChange={onSourceShownChange}
                />
            </Flex>

            <CategoryFilter value={category} onChange={onCategoryChange} />

            <Flex alignItems="center" gap="2">
                <Flex minW="0" flex="1" alignItems="center" gap="1">
                    {hiddenLevels.length > 0 && (
                        <>
                            <Text textStyle="caption">Hiding</Text>

                            <LevelBadgeList levels={hiddenLevels} />
                        </>
                    )}

                    {shownSources.length > 0 && (
                        <Text minW="0" textStyle="caption" truncate>
                            Only {sourceNames}
                        </Text>
                    )}
                </Flex>

                <Text textStyle="caption">{pets.length} shown</Text>
            </Flex>

            <Flex
                mx="-1"
                px="1"
                minH="0"
                flex="1"
                flexDir="column"
                gap="1"
                overflowY="auto"
            >
                {pets.length > 0 ? (
                    <PetList
                        atlas={atlas}
                        pets={pets}
                        levels={levels}
                        souls={souls}
                        selectedPetId={selectedPetId}
                        onSelect={onPetSelect}
                        onLevelChange={onLevelChange}
                    />
                ) : (
                    <Text py="4" color="app.muted" fontSize="sm">
                        No pets match. Try a monster name, or clear the filters.
                    </Text>
                )}
            </Flex>
        </Card>
    )
}
