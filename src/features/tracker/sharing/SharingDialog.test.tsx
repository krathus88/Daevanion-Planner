import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { AuthState } from "@account/auth"
import { renderWithChakra } from "@test/renderWithChakra"
import type { TrackerCharacter } from "@tracker/types"
import { SharingDialog } from "./SharingDialog"
import type { TrackerShare } from "./trackerShares"

const mocks = vi.hoisted(() => {
    return {
        auth: { status: "signedOut", error: null } as AuthState,
        shares: [] as TrackerShare[],
        request: vi.fn(),
        accept: vi.fn(),
        shareBack: vi.fn(),
        setHidden: vi.fn(),
        end: vi.fn(),
        signIn: vi.fn(),
    }
})

vi.mock("@account/hooks/useAuth", () => {
    return { useAuth: () => mocks.auth }
})

vi.mock("@account/auth", () => {
    return { signIn: mocks.signIn }
})

vi.mock("./trackerShares", () => {
    return {
        readTrackerShares: () => mocks.shares,
        subscribeToTrackerShares: () => () => {},
        requestTrackerShare: mocks.request,
        acceptTrackerShare: mocks.accept,
        shareTrackerBack: mocks.shareBack,
        setTrackerShareHidden: mocks.setHidden,
        endTrackerShare: mocks.end,
    }
})

const SIGNED_IN: AuthState = {
    status: "signedIn",
    userId: "me",
    name: "Krathus",
    discordId: "200349320254455808",
    isReporter: false,
}

const CHARACTERS: TrackerCharacter[] = [
    { id: "a", name: "Aria", classId: "cleric", server: "siel" },
    { id: "b", name: "Bran", classId: "templar", server: "siel" },
]

const share = (
    own: boolean,
    status: TrackerShare["status"],
    name: string,
    hidden: string[] = [],
    offered = false,
): TrackerShare => {
    return {
        ownerId: own ? "me" : name,
        viewerId: own ? name : "me",
        status: status,
        hidden: hidden,
        offered: offered,
        requestedAt: 0,
        name: name,
        discordId: "123456789012345678",
        own: own,
    }
}

const open = () => {
    return renderWithChakra(
        <SharingDialog characters={CHARACTERS} open onOpenChange={() => {}} />,
    )
}

beforeEach(() => {
    mocks.auth = SIGNED_IN
    mocks.shares = []
    mocks.request.mockReset()
    mocks.accept.mockReset()
    mocks.shareBack.mockReset()
    mocks.setHidden.mockReset()
    mocks.end.mockReset()
    mocks.signIn.mockReset()
})

describe("SharingDialog", () => {
    it("asks to log in first", async () => {
        mocks.auth = { status: "signedOut", error: null }
        open()

        await userEvent.click(
            screen.getByRole("button", { name: "Log in with Discord" }),
        )

        expect(mocks.signIn).toHaveBeenCalled()
        expect(screen.queryByText("Who sees yours")).toBeNull()
    })

    it("shows the user's own Discord id to hand out", () => {
        open()

        expect(screen.getByText("200349320254455808")).toBeDefined()
        expect(
            screen.getByRole("button", { name: "Copy your Discord id" }),
        ).toBeDefined()
    })

    it("asks only for a real Discord id, then says how it went", async () => {
        mocks.request.mockResolvedValue("unknown")
        open()

        const field = screen.getByRole("textbox", {
            name: "Discord id of the member whose characters to see",
        })
        const ask = screen.getByRole("button", { name: "Ask" })

        await userEvent.type(field, "1234")

        expect(ask).toHaveProperty("disabled", true)

        await userEvent.clear(field)
        await userEvent.type(field, "260192374729342978")
        await userEvent.click(ask)

        expect(mocks.request).toHaveBeenCalledWith("260192374729342978", false)
        expect(
            await screen.findByText(
                "No member with that Discord id has logged in here yet.",
            ),
        ).toBeDefined()
        // A failed request keeps the id to fix.
        expect(field).toHaveProperty("value", "260192374729342978")
    })

    it("clears the field once a request is sent", async () => {
        mocks.request.mockResolvedValue("sent")
        open()

        const field = screen.getByRole("textbox", {
            name: "Discord id of the member whose characters to see",
        })

        await userEvent.type(field, "260192374729342978{Enter}")

        expect(
            await screen.findByText(
                "Request sent: their characters show here once they accept.",
            ),
        ).toBeDefined()
        expect(field).toHaveProperty("value", "")
    })

    it("asks with the user's own characters on offer", async () => {
        mocks.request.mockResolvedValue("sent")
        open()

        await userEvent.click(
            screen.getByRole("checkbox", { name: /Share mine too/ }),
        )
        await userEvent.type(
            screen.getByRole("textbox", {
                name: "Discord id of the member whose characters to see",
            }),
            "260192374729342978{Enter}",
        )

        expect(mocks.request).toHaveBeenCalledWith("260192374729342978", true)
    })

    it("accepts one way, or both ways and asks for theirs, or declines", async () => {
        mocks.shares = [share(true, "pending", "Ashe")]
        open()

        expect(screen.getByText("Requests")).toBeDefined()
        expect(screen.getByText(/wants to see your characters/)).toBeDefined()

        await userEvent.click(
            screen.getByRole("button", { name: "Accept one way" }),
        )
        await userEvent.click(
            screen.getByRole("button", { name: "Accept & ask for theirs" }),
        )
        await userEvent.click(screen.getByRole("button", { name: "Decline" }))

        expect(mocks.accept).toHaveBeenNthCalledWith(1, "Ashe")
        expect(mocks.accept).toHaveBeenNthCalledWith(2, "Ashe", true)
        expect(mocks.end).toHaveBeenCalledWith("me", "Ashe")
    })

    it("accepts an offered request both ways", async () => {
        mocks.shares = [share(true, "pending", "Ashe", [], true)]
        open()

        expect(screen.getByText(/shares theirs/)).toBeDefined()

        await userEvent.click(
            screen.getByRole("button", { name: "Accept both ways" }),
        )

        expect(mocks.accept).toHaveBeenCalledWith("Ashe", true)
    })

    it("offers only a plain accept when the user already sees theirs", () => {
        mocks.shares = [
            share(true, "pending", "Ashe"),
            share(false, "accepted", "Ashe"),
        ]
        open()

        expect(screen.getByRole("button", { name: "Accept" })).toBeDefined()
        expect(
            screen.queryByRole("button", { name: /both ways|theirs/ }),
        ).toBeNull()
    })

    it("asks a viewer for theirs back", async () => {
        mocks.shares = [share(true, "accepted", "Ashe")]
        open()

        await userEvent.click(
            screen.getByRole("button", { name: "Ask for theirs" }),
        )

        expect(mocks.request).toHaveBeenCalledWith("123456789012345678")
    })

    it("shares the user's back with someone they see, no answer needed", async () => {
        mocks.shares = [share(false, "accepted", "Bee")]
        open()

        await userEvent.click(
            screen.getByRole("button", { name: "Share mine back" }),
        )

        expect(mocks.shareBack).toHaveBeenCalledWith("Bee")
    })

    it("marks shares that go both ways", () => {
        mocks.shares = [
            share(true, "accepted", "Bee"),
            share(false, "accepted", "Bee"),
        ]
        open()

        expect(screen.getByText(/sees 2 of 2 · both ways/)).toBeDefined()
        expect(
            screen.queryByRole("button", { name: "Share mine back" }),
        ).toBeNull()
        expect(
            screen.queryByRole("button", { name: "Ask for theirs" }),
        ).toBeNull()
    })

    it("shows every character to a viewer by default and hides one on untick", async () => {
        mocks.shares = [share(true, "accepted", "Ashe")]
        open()

        expect(screen.getByText(/sees 2 of 2/)).toBeDefined()

        await userEvent.click(screen.getByRole("checkbox", { name: "Bran" }))

        expect(mocks.setHidden).toHaveBeenCalledWith("Ashe", ["b"])
    })

    it("shows a hidden character again", async () => {
        mocks.shares = [share(true, "accepted", "Ashe", ["a", "gone"])]
        open()

        expect(screen.getByText(/sees 1 of 2/)).toBeDefined()

        await userEvent.click(screen.getByRole("checkbox", { name: "Aria" }))

        expect(mocks.setHidden).toHaveBeenCalledWith("Ashe", [])
    })

    it("stops sharing after confirming", async () => {
        mocks.shares = [share(true, "accepted", "Ashe")]
        open()

        await userEvent.click(screen.getByRole("button", { name: "Remove" }))

        expect(mocks.end).not.toHaveBeenCalled()

        await userEvent.click(
            screen.getByRole("button", { name: "Stop sharing" }),
        )

        expect(mocks.end).toHaveBeenCalledWith("me", "Ashe")
    })

    it("lists whom the user sees or asked, and cancels a request", async () => {
        mocks.shares = [
            share(false, "accepted", "Bee"),
            share(false, "pending", "Cid"),
        ]
        open()

        expect(screen.getByText("Bee")).toBeDefined()
        expect(screen.getByText(/waiting for their answer/)).toBeDefined()

        await userEvent.click(screen.getByRole("button", { name: "Cancel" }))

        expect(mocks.end).toHaveBeenCalledWith("Cid", "me")
    })
})
