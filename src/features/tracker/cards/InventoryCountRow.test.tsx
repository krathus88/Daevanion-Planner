import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { renderWithChakra } from "@test/renderWithChakra"
import { InventoryCountRow } from "./InventoryCountRow"

const keys = { icon: "key.webp", name: "Hidden Cube keys" }

describe("InventoryCountRow", () => {
    it("shows a dash until set", () => {
        renderWithChakra(
            <InventoryCountRow
                {...keys}
                ownerLabel="Testchar"
                onChange={vi.fn()}
            />,
        )

        expect(
            screen.getByRole("button", {
                name: "Hidden Cube keys, Testchar: not set, edit",
            }),
        ).toHaveTextContent("—")
    })

    it("groups the count's thousands", () => {
        renderWithChakra(
            <InventoryCountRow
                icon="coin.webp"
                name="Season Coins"
                count={12345}
                ownerLabel="Testchar"
                onChange={vi.fn()}
            />,
        )

        expect(
            screen.getByRole("button", {
                name: "Season Coins, Testchar: 12345, edit",
            }),
        ).toHaveTextContent("12,345")
    })

    it("edits the count", async () => {
        const onChange = vi.fn()

        renderWithChakra(
            <InventoryCountRow
                {...keys}
                count={35}
                ownerLabel="Testchar"
                onChange={onChange}
            />,
        )

        await userEvent.click(
            screen.getByRole("button", {
                name: "Hidden Cube keys, Testchar: 35, edit",
            }),
        )

        const field = screen.getByRole("textbox", {
            name: "Hidden Cube keys, Testchar",
        })

        await userEvent.type(field, "7")

        expect(onChange).toHaveBeenLastCalledWith(7)
    })

    it("takes no input while the companion app fills it", () => {
        renderWithChakra(
            <InventoryCountRow
                {...keys}
                count={35}
                ownerLabel="Testchar"
                locked
                onChange={vi.fn()}
            />,
        )

        const button = screen.getByRole("button", {
            name: "Hidden Cube keys, Testchar: 35, edit",
        })

        expect(button.closest("[inert]")).not.toBeNull()
    })
})
