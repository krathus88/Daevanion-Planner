import { levelFromSouls, PET_LEVELS } from "@pets/logic/petLevels"
import { SHOP_SOURCE_IDS, type ShopSourceId } from "@pets/config/shopSources"
import {
    readPetCollection,
    subscribeToPetCollection,
    writePetCollection,
} from "@pets/storage/petCollection"
import { requestPersistentStorage } from "@planner/storage/persistStorage"
import { useSyncExternalStore } from "react"

export const usePetCollection = () => {
    const collection = useSyncExternalStore(
        subscribeToPetCollection,
        readPetCollection,
    )

    // 0 marks the pet as locked again. Its souls restart at the level's start.
    const changeLevel = (petId: number, level: number) => {
        const current = readPetCollection()
        const nextLevels = { ...current.levels }
        const nextSouls = { ...current.souls }

        delete nextSouls[petId]

        if (level > 0) {
            nextLevels[petId] = level
        } else {
            delete nextLevels[petId]
        }

        writePetCollection({
            ...current,
            levels: nextLevels,
            souls: nextSouls,
        })
        requestPersistentStorage()
    }

    // Total souls for many pets in one save; their levels follow.
    const changeSouls = (updates: { petId: number; souls: number }[]) => {
        const current = readPetCollection()
        const nextLevels = { ...current.levels }
        const nextSouls = { ...current.souls }

        for (const update of updates) {
            const level = levelFromSouls(update.souls)

            nextSouls[update.petId] = update.souls

            if (level > 0) {
                nextLevels[update.petId] = level
            } else {
                delete nextLevels[update.petId]
            }
        }

        writePetCollection({
            ...current,
            levels: nextLevels,
            souls: nextSouls,
        })
        requestPersistentStorage()
    }

    const changeLevelHidden = (level: number, hidden: boolean) => {
        const current = readPetCollection()

        writePetCollection({
            ...current,
            hiddenLevels: PET_LEVELS.filter((item) => {
                return item === level
                    ? hidden
                    : current.hiddenLevels.includes(item)
            }),
        })
    }

    const changeSourceShown = (source: ShopSourceId, shown: boolean) => {
        const current = readPetCollection()

        writePetCollection({
            ...current,
            shownSources: SHOP_SOURCE_IDS.filter((item) => {
                return item === source
                    ? shown
                    : current.shownSources.includes(item)
            }),
        })
    }

    const changeMinimized = (minimized: boolean) => {
        writePetCollection({ ...readPetCollection(), minimized: minimized })
    }

    const changeListMinimized = (listMinimized: boolean) => {
        writePetCollection({
            ...readPetCollection(),
            listMinimized: listMinimized,
        })
    }

    const dismissTip = () => {
        writePetCollection({ ...readPetCollection(), tipDismissed: true })
    }

    return {
        levels: collection.levels,
        souls: collection.souls,
        hiddenLevels: collection.hiddenLevels,
        shownSources: collection.shownSources,
        minimized: collection.minimized,
        listMinimized: collection.listMinimized,
        tipDismissed: collection.tipDismissed,
        changeLevel: changeLevel,
        changeSouls: changeSouls,
        changeLevelHidden: changeLevelHidden,
        changeSourceShown: changeSourceShown,
        changeMinimized: changeMinimized,
        changeListMinimized: changeListMinimized,
        dismissTip: dismissTip,
    }
}
