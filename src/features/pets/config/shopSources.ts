import { PET_MAP_IDS, type PetMapId } from "@pets/config/petMaps"

// Where a pet can be had, like the companion's shop panel tags it (its
// shop.Tags): each map its soul monsters spawn on (or nowhere in the wild), a
// dungeon (its boss or regular monsters) dropping its soul, and only field
// bosses dropping it. A pet can have several. The Shop check and the pet
// list's gear menu filter by them. Kept apart from logic/shopFilters so the
// saved collection can read them without loading the pets logic.
export type ShopSourceId = PetMapId | "notWild" | "dungeon" | "fieldBoss"

// The sources that aren't a map, in display order.
export const OTHER_SHOP_SOURCE_IDS: ShopSourceId[] = [
    "notWild",
    "dungeon",
    "fieldBoss",
]

export const SHOP_SOURCE_IDS: ShopSourceId[] = [
    ...PET_MAP_IDS,
    ...OTHER_SHOP_SOURCE_IDS,
]
