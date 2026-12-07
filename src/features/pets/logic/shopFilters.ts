import { PET_BOSSES } from "@pets/config/petBosses"
import { PET_MAP_IDS, PET_MAPS } from "@pets/config/petMaps"
import { SHOP_SOURCE_IDS, type ShopSourceId } from "@pets/config/shopSources"
import type { Pet, PetAtlas } from "@pets/data/petAtlas"
import { getPetMapCounts, getPetMonsters } from "@pets/logic/petFinder"
import { getFieldBossText, getPetDungeons } from "@pets/logic/petLabels"
import type { ShopPet } from "@pets/logic/shopCheck"

export const getShopSourceName = (source: ShopSourceId) => {
    switch (source) {
        case "notWild":
            return "Not in the wild"
        case "dungeon":
            return "Dungeon"
        case "fieldBoss":
            return "Field boss"
        default:
            return PET_MAPS[source].name
    }
}

// A pet's sources, in SHOP_SOURCE_IDS order. "notWild" stands alone, for a
// pet with no other source, like the companion's shop.Tags.
export const getShopSources = (atlas: PetAtlas, pet: Pet) => {
    const counts = getPetMapCounts(atlas, pet)
    const sources: ShopSourceId[] = PET_MAP_IDS.filter((mapId) => {
        return (counts[mapId] ?? 0) > 0
    })

    if (PET_BOSSES[pet.id] || getPetDungeons(pet).length > 0) {
        sources.push("dungeon")
    }

    if (getFieldBossText(getPetMonsters(atlas, pet))) {
        sources.push("fieldBoss")
    }

    if (sources.length === 0) {
        sources.push("notWild")
    }

    return sources
}

// How many pets have each source (a pet counts under each of its own).
export const countPetSources = (atlas: PetAtlas, pets: Pet[]) => {
    const counts = Object.fromEntries(
        SHOP_SOURCE_IDS.map((source) => [source, 0]),
    ) as Record<ShopSourceId, number>

    for (const pet of pets) {
        for (const source of getShopSources(atlas, pet)) {
            counts[source]++
        }
    }

    return counts
}

export const countShopSources = (atlas: PetAtlas, items: ShopPet[]) => {
    return countPetSources(
        atlas,
        items.map((item) => item.pet),
    )
}

const hasAnySource = (atlas: PetAtlas, pet: Pet, sources: ShopSourceId[]) => {
    return getShopSources(atlas, pet).some((source) => {
        return sources.includes(source)
    })
}

// Keeps pets with any picked source; none picked keeps them all. The pet
// list's gear menu filters by the same sources.
export const filterPetsBySources = (
    atlas: PetAtlas,
    pets: Pet[],
    sources: ShopSourceId[],
) => {
    if (sources.length === 0) {
        return pets
    }

    return pets.filter((pet) => hasAnySource(atlas, pet, sources))
}

// filterPetsBySources for the Shop check's pets on sale.
export const filterShopPets = (
    atlas: PetAtlas,
    items: ShopPet[],
    sources: ShopSourceId[],
) => {
    if (sources.length === 0) {
        return items
    }

    return items.filter((item) => hasAnySource(atlas, item.pet, sources))
}
