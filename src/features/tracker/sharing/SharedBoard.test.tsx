import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"
import { renderWithChakra } from "@test/renderWithChakra"
import { getResetPeriods } from "@tracker/logic/resetPeriods"
import { parseTrackerData } from "@tracker/storage/trackerData"
import { SharedBoard } from "./SharedBoard"
import type { SharedTracker } from "./sharedTrackers"

const tracker = (characters: unknown[]): SharedTracker => {
    return {
        ownerId: "ashe",
        data: parseTrackerData({
            characters: characters,
            tasks: null,
            counts: {},
            entries: {},
            minimized: [],
            goalsOpen: [],
            ignored: {},
            energy: {},
            cubeKeys: { a: 7 },
            seasonCoins: {},
            arena: {},
            corridorHolds: {},
            corridorsLeft: {},
            declined: [],
            notes: {},
            membership: true,
        }),
        gear: "1301:3200:183500:Aria",
    }
}

const ARIA = { id: "a", name: "Aria", classId: "cleric", server: "siel" }

describe("SharedBoard", () => {
    it("shows another member's characters without any controls", () => {
        renderWithChakra(
            <SharedBoard
                tracker={tracker([ARIA])}
                periods={getResetPeriods(Date.now())}
                ownerName="Ashe"
            />,
        )

        expect(screen.getByText("Aria")).toBeDefined()
        // Item level and power from the owner's companion.
        expect(screen.getByText(/3200 iLvl/)).toBeDefined()
        // Tasks show just their numbers: no pips, steppers, entry buttons
        // or ignore toggles.
        expect(
            screen.getAllByLabelText(/, Aria: \d+ of \d+ done$/),
        ).not.toEqual([])
        expect(screen.queryAllByRole("button", { name: /^(Use|Max)/ })).toEqual(
            [],
        )
        expect(screen.queryAllByRole("spinbutton")).toEqual([])
        expect(screen.queryAllByRole("textbox")).toEqual([])
        expect(
            screen.queryAllByRole("button", {
                name: /^(Ignore|Stop ignoring):/,
            }),
        ).toEqual([])
        expect(screen.queryByRole("button", { name: /note/i })).toBeNull()
        // Odyle Energy and the item counts take no input, like the
        // companion's.
        for (const button of screen.getAllByRole("button", {
            name: /, edit$/,
        })) {
            expect(button.closest("[inert]")).not.toBeNull()
        }
    })

    it("still minimizes cards, on this page only", async () => {
        renderWithChakra(
            <SharedBoard
                tracker={tracker([ARIA])}
                periods={getResetPeriods(Date.now())}
                ownerName="Ashe"
            />,
        )

        await userEvent.click(
            screen.getByRole("button", { name: "Minimize all" }),
        )

        expect(screen.getByRole("button", { name: "Expand all" })).toBeDefined()
    })

    it("says when nothing is shared", () => {
        renderWithChakra(
            <SharedBoard
                tracker={tracker([])}
                periods={getResetPeriods(Date.now())}
                ownerName="Ashe"
            />,
        )

        expect(
            screen.getByText("Ashe shares no characters with you right now."),
        ).toBeDefined()
    })
})
