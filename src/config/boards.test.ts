import { describe, expect, it } from "vitest"
import { ALL_BOARDS_IDS, isAllBoardsBoard } from "./boards"

describe("All boards", () => {
    it("plans the main boards, then Ariel and Marchutan", () => {
        expect(ALL_BOARDS_IDS).toEqual([
            "nezekan",
            "zikel",
            "vaizel",
            "triniel",
            "ariel",
            "marchutan",
        ])
    })

    it("leaves Azphel to its own board", () => {
        expect(isAllBoardsBoard("azphel")).toBe(false)
        expect(isAllBoardsBoard("marchutan")).toBe(true)
    })
})
