import {
    readGameBoards,
    subscribeToGameSnapshots,
} from "@account/game/gameSync"
import type { BoardId } from "@config/boards"
import { followGameBoards } from "@planner/logic/gameBoards"
import { useState, useSyncExternalStore } from "react"

// Acquired nodes per board, read from the game.
export type GameReadings = Partial<Record<BoardId, string[]>>

// The character a reading follows, by the game's server number.
export type GameReadingSource = {
    name: string
    server: number
}

// A board as it was when checked. With a source, the companion sent it and
// it follows that character's board from then on; a screenshot has none.
type GameReading = {
    acquired: string[]
    source?: GameReadingSource
}

export type StoredGameReadings = Partial<Record<BoardId, GameReading>>

// Kept above the boards so switching board keeps what was read. Not saved:
// a reading is only worth as much as the screenshot or character it came from.
export const useGameCheck = (layout: BoardId) => {
    const gameBoards = useSyncExternalStore(
        subscribeToGameSnapshots,
        readGameBoards,
    )

    const [stored, setStored] = useState<StoredGameReadings>({})
    // Boards read while another board was open, until they're opened.
    const [unseen, setUnseen] = useState<BoardId[]>([])
    const [openLayout, setOpenLayout] = useState(layout)

    if (layout !== openLayout) {
        setOpenLayout(layout)
        setUnseen((previous) => {
            return previous.filter((boardId) => boardId !== layout)
        })
    }

    const addReading = (
        boardId: BoardId,
        acquired: string[],
        source?: GameReadingSource,
    ) => {
        setStored((previous) => {
            return {
                ...previous,
                [boardId]: { acquired: acquired, source: source },
            }
        })

        if (boardId !== layout) {
            setUnseen((previous) => {
                return previous.includes(boardId)
                    ? previous
                    : [...previous, boardId]
            })
        }
    }

    const clearReading = (boardId: BoardId) => {
        setStored((previous) => {
            const next = { ...previous }
            delete next[boardId]
            return next
        })
        setUnseen((previous) => {
            return previous.filter((id) => id !== boardId)
        })
    }

    const clearAll = () => {
        setStored({})
        setUnseen([])
    }

    const readings = followGameBoards(stored, gameBoards)

    return {
        readings: readings,
        unseen: unseen,
        addReading: addReading,
        clearReading: clearReading,
        clearAll: clearAll,
    }
}

export type GameCheck = ReturnType<typeof useGameCheck>
