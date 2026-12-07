import { screen } from "@testing-library/react"
import { renderWithChakra } from "@test/renderWithChakra"
import { describe, expect, it } from "vitest"
import { DungeonSource } from "./DungeonSource"

describe("DungeonSource", () => {
    it("lists each dungeon with its count, mode and note", () => {
        renderWithChakra(
            <DungeonSource
                entries={[
                    {
                        dungeon: "Draupnir",
                        mode: "conquest",
                        count: "8",
                        note: "Only 3 in Exploration",
                    },
                    { dungeon: "Shattered Arkanis" },
                ]}
                field={true}
            />,
        )

        expect(
            screen.getByText(
                /also drops from regular monsters in these dungeons/,
            ),
        ).toBeInTheDocument()
        expect(screen.getByText("8 per run")).toBeInTheDocument()
        expect(screen.getByText("Conquest")).toBeInTheDocument()
        expect(screen.getByText("Only 3 in Exploration")).toBeInTheDocument()
        expect(screen.getByText("Shattered Arkanis")).toBeInTheDocument()
    })

    it("says a pet without open-world spawns drops only there", () => {
        renderWithChakra(
            <DungeonSource
                entries={[{ dungeon: "Krao Cave", mode: "conquest" }]}
                field={false}
            />,
        )

        expect(
            screen.getByText(
                /^Its soul drops from regular monsters in this dungeon/,
            ),
        ).toBeInTheDocument()
    })
})
