import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { renderWithChakra } from "@test/renderWithChakra"
import { getResetPeriods } from "@tracker/logic/resetPeriods"
import { parseTrackerData } from "@tracker/storage/trackerData"
import type { TrackerData } from "@tracker/types"
import { SharedBoard } from "./SharedBoard"
import { SharedBoards } from "./SharedBoards"
import type { SharedTracker } from "./sharedTrackers"
import type { TrackerShare } from "./trackerShares"

const tracker = (
    ownerId: string,
    characters: unknown[],
    ignored: TrackerData["ignored"] = {},
): SharedTracker => {
    return {
        ownerId: ownerId,
        data: parseTrackerData({
            characters: characters,
            tasks: null,
            counts: {},
            entries: {},
            minimized: [],
            goalsOpen: [],
            ignored: ignored,
            energy: {},
            cubeKeys: { a: 7 },
            seasonCoins: {},
            arena: {},
            corridorHolds: {},
            corridorsLeft: {},
            pityLeft: {},
            declined: [],
            notes: {},
            membership: true,
        }),
        gear: "1301:3200:183500:Aria",
    }
}

const share = (ownerId: string, name: string): TrackerShare => {
    return {
        ownerId: ownerId,
        viewerId: "me",
        status: "accepted",
        hidden: [],
        offered: false,
        requestedAt: 0,
        name: name,
        discordId: "123456789012345678",
        own: false,
    }
}

const ARIA = { id: "a", name: "Aria", classId: "cleric", server: "siel" }
const BRAN = { id: "b", name: "Bran", classId: "templar", server: "siel" }

const periods = getResetPeriods(Date.now())

const renderBoard = (
    shared: SharedTracker,
    choices?: TrackerData["sharedIgnored"][string],
) => {
    const onIgnoredChange = vi.fn()

    renderWithChakra(
        <SharedBoard
            tracker={shared}
            periods={periods}
            ownerName="Ashe"
            minimized={[]}
            goalsOpen={[]}
            choices={choices}
            onMinimizedChange={vi.fn()}
            onGoalsOpenChange={vi.fn()}
            onIgnoredChange={onIgnoredChange}
        />,
    )

    return onIgnoredChange
}

describe("SharedBoard", () => {
    it("shows another member's characters with no controls but ignoring", () => {
        renderBoard(tracker("ashe", [ARIA]))

        expect(screen.getByText("Aria")).toBeDefined()
        // Item level and power from the owner's companion.
        expect(screen.getByText(/3200 iLvl/)).toBeDefined()
        // Tasks show just their numbers: no pips, steppers or entry buttons.
        expect(
            screen.getAllByLabelText(/, Aria: \d+ of \d+ done$/),
        ).not.toEqual([])
        expect(screen.queryAllByRole("button", { name: /^(Use|Max)/ })).toEqual(
            [],
        )
        expect(screen.queryAllByRole("spinbutton")).toEqual([])
        expect(screen.queryAllByRole("textbox")).toEqual([])
        expect(screen.queryByRole("button", { name: /note/i })).toBeNull()
        // No countdowns or Minimize all: the tabs' section has that.
        expect(
            screen.queryByRole("button", { name: "Minimize all" }),
        ).toBeNull()
        // Odyle Energy and the item counts take no input, like the
        // companion's.
        for (const button of screen.getAllByRole("button", {
            name: /, edit$/,
        })) {
            expect(button.closest("[inert]")).not.toBeNull()
        }
        // Tasks can still be ignored, for the viewer only.
        expect(
            screen.getByRole("button", { name: "Ignore: Nightmare, Aria" }),
        ).toBeDefined()
    })

    it("ignores a task as the viewer's own choice", async () => {
        const shared = tracker("ashe", [ARIA], { a: ["duty-missions"] })
        const onIgnoredChange = renderBoard(shared)

        await userEvent.click(
            screen.getByRole("button", { name: "Ignore: Nightmare, Aria" }),
        )

        // It fades out first, then is saved.
        await waitFor(() => {
            expect(onIgnoredChange).toHaveBeenCalledWith(
                "ashe",
                shared.data.ignored,
                "a",
                "nightmare",
                true,
            )
        })
    })

    it("starts from the member's ignored tasks, the viewer's choices on top", async () => {
        renderBoard(
            tracker("ashe", [ARIA], { a: ["nightmare", "supply-requests"] }),
            { a: { "supply-requests": false } },
        )

        await userEvent.click(
            screen.getByRole("button", { name: /^Ignored · / }),
        )

        expect(
            await screen.findByRole("button", {
                name: "Stop ignoring: Nightmare, Aria",
            }),
        ).toBeDefined()
        expect(
            screen.getByRole("button", {
                name: "Ignore: Supply Requests, Aria",
            }),
        ).toBeDefined()
    })

    it("says when nothing is shared", () => {
        renderBoard(tracker("ashe", []))

        expect(
            screen.getByText("Ashe shares no characters with you right now."),
        ).toBeDefined()
    })
})

describe("SharedBoards", () => {
    const renderTabs = () => {
        renderWithChakra(
            <SharedBoards
                seeing={[share("ashe", "Ashe"), share("fore", "Foreseen")]}
                trackers={[tracker("ashe", [ARIA]), tracker("fore", [BRAN])]}
                periods={periods}
                ignored={{}}
                onIgnoredChange={vi.fn()}
            />,
        )
    }

    it("shows a tab per member, one member's characters at a time", async () => {
        renderTabs()

        expect(
            screen.getByRole("button", { name: /Shared with you/ }),
        ).toBeDefined()
        expect(screen.getByRole("tab", { name: "Ashe" })).toHaveAttribute(
            "aria-selected",
            "true",
        )
        expect(screen.getByRole("article", { name: "Aria" })).toBeDefined()
        expect(screen.queryByRole("article", { name: "Bran" })).toBeNull()

        await userEvent.click(screen.getByRole("tab", { name: "Foreseen" }))

        expect(screen.getByRole("article", { name: "Bran" })).toBeDefined()
        expect(screen.queryByRole("article", { name: "Aria" })).toBeNull()
    })

    it("minimizes the open tab's cards from the section's title line", async () => {
        renderTabs()

        const toggle = screen.getByRole("button", { name: /Shared with you/ })

        // Beside the section's toggle, not inside it.
        expect(
            within(toggle).queryByRole("button", { name: "Minimize all" }),
        ).toBeNull()

        await userEvent.click(
            screen.getByRole("button", { name: "Minimize all" }),
        )

        expect(screen.getByRole("button", { name: "Expand all" })).toBeDefined()

        // Each member's cards fold on their own.
        await userEvent.click(screen.getByRole("tab", { name: "Foreseen" }))

        expect(
            screen.getByRole("button", { name: "Minimize all" }),
        ).toBeDefined()

        // Folded away, the section hides it.
        await userEvent.click(toggle)

        expect(
            screen.queryByRole("button", { name: "Minimize all" }),
        ).toBeNull()
    })

    it("shows nothing while no one shares", () => {
        const { container } = renderWithChakra(
            <SharedBoards
                seeing={[]}
                trackers={[]}
                periods={periods}
                ignored={{}}
                onIgnoredChange={vi.fn()}
            />,
        )

        expect(container.textContent).toBe("")
    })
})
