import { createContext, useContext } from "react"

// Whether the companion app fills a page's fields right now (Pets: levels
// and souls; Crafting: bag counts), so they show the game's value and take
// no input. The Tracker locks per field instead (tracker/context).
export const CompanionLockedContext = createContext(false)

export const useCompanionLocked = () => {
    return useContext(CompanionLockedContext)
}

// Why a locked field takes no input, shown on hover (CompanionLocked): the
// Tracker's shared boards say whose they are instead.
export const LockedReasonContext = createContext("Filled by the companion app")
