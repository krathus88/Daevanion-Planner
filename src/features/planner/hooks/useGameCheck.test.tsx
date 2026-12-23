import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { useGameCheck } from "./useGameCheck"

const KEY = "daevanion:game:v1:1301:CoolDown"
const SOURCE = { name: "CoolDown", server: 1301 }

// Stores a snapshot the way cloud sync does: write the row, then tell the page.
const receiveAriel = (cells: number[], boardsAt: number) => {
    window.localStorage.setItem(
        KEY,
        JSON.stringify({
            v: 1,
            character: { name: "CoolDown", server: 1301, class: 10 },
            boards: { "5": cells },
            boardsAt: boardsAt,
        }),
    )
    window.dispatchEvent(new StorageEvent("storage", { key: KEY }))
}

afterEach(() => {
    window.localStorage.clear()
})

describe("useGameCheck", () => {
    it("follows a node taken and taken back in game after the check", () => {
        receiveAriel([113], 1)
        const { result } = renderHook(() => useGameCheck("ariel"))

        act(() => result.current.addReading("ariel", ["7,7"], SOURCE))
        expect(result.current.readings.ariel).toEqual(["7,7"])

        // Cell 165 is Ariel's (10,14).
        act(() => receiveAriel([113, 165], 2))
        expect(result.current.readings.ariel).toEqual(["7,7", "10,14"])

        act(() => receiveAriel([113], 3))
        expect(result.current.readings.ariel).toEqual(["7,7"])
    })

    it("keeps a screenshot as read, also over a followed board", () => {
        receiveAriel([113], 1)
        const { result } = renderHook(() => useGameCheck("ariel"))

        act(() => result.current.addReading("ariel", ["7,7"], SOURCE))
        act(() => result.current.addReading("ariel", ["0,0"]))
        act(() => receiveAriel([113, 165], 2))

        expect(result.current.readings.ariel).toEqual(["0,0"])
    })

    it("stays cleared when a new snapshot comes in", () => {
        receiveAriel([113], 1)
        const { result } = renderHook(() => useGameCheck("ariel"))

        act(() => result.current.addReading("ariel", ["7,7"], SOURCE))
        act(() => result.current.clearReading("ariel"))
        act(() => receiveAriel([113, 165], 2))

        expect(result.current.readings).toEqual({})
    })

    it("keeps the last reading when the character's boards are gone", () => {
        const { result } = renderHook(() => useGameCheck("ariel"))

        act(() => result.current.addReading("ariel", ["7,7"], SOURCE))

        expect(result.current.readings.ariel).toEqual(["7,7"])
    })
})
