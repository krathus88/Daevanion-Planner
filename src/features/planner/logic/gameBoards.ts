import { GAME_BOARDS } from "@account/game/gameIds"
import type { GameBoards } from "@account/game/gameSync"
import { ALL_BOARDS_IDS, BOARD_IDS, type BoardId } from "@config/boards"
import { layouts } from "@planner/config/layouts"
import type {
    GameReadings,
    StoredGameReadings,
} from "@planner/hooks/useGameCheck"

// The game numbers a board's cells 1-225, row by row, in a 15 x 15 grid with
// the board centered in it (Ariel and Azphel fill it, the main boards sit 1-2 cells in).
const GAME_GRID = 15

// The companion's acquired cells as the planner's "row,col" keys, per board.
// Cells outside a board's grid or on a gap are left out.
export const toGameReadings = (boards: Record<string, number[]>) => {
    const readings: GameReadings = {}

    for (const [number, cells] of Object.entries(boards)) {
        const boardId = GAME_BOARDS[number]

        if (!boardId) {
            continue
        }

        const grid = layouts[boardId].grid
        const offset = (GAME_GRID - grid.length) / 2
        const acquired: string[] = []

        for (const cell of cells) {
            const row = Math.floor((cell - 1) / GAME_GRID) - offset
            const column = ((cell - 1) % GAME_GRID) - offset
            const symbol = grid[row]?.[column]

            if (symbol !== undefined && symbol !== ".") {
                acquired.push(`${row},${column}`)
            }
        }

        readings[boardId] = acquired
    }

    return readings
}

// Each checked board's acquired nodes now: the latest its character's
// companion sent, else (a screenshot, or a character no longer there) as read.
export const followGameBoards = (
    stored: StoredGameReadings,
    characters: readonly GameBoards[],
) => {
    const readings: GameReadings = {}

    for (const boardId of BOARD_IDS) {
        const reading = stored[boardId]

        if (!reading) {
            continue
        }

        const source = reading.source
        const character = characters.find((candidate) => {
            return (
                candidate.name === source?.name &&
                candidate.server === source.server
            )
        })
        const latest = character && toGameReadings(character.boards)[boardId]

        readings[boardId] = latest ?? reading.acquired
    }

    return readings
}

// The boards a check against the game reads: only the open one from This
// board, every All boards board the game sent from All boards.
export const pickCheckedBoards = (
    readings: GameReadings,
    scope: "board" | "all",
    openBoardId: BoardId,
) => {
    const boards = scope === "all" ? ALL_BOARDS_IDS : BOARD_IDS
    return boards.filter((boardId) => {
        return (
            readings[boardId] !== undefined &&
            (scope === "all" || boardId === openBoardId)
        )
    })
}
