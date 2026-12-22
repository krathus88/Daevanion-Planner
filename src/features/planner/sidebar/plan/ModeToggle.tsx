import { SegmentGroup } from "@chakra-ui/react"
import { startTransition, useOptimistic } from "react"
import { useBoard } from "@planner/context/boardContext"
import type { BoardView } from "@planner/types"

const modes: { value: BoardView; label: string }[] = [
    { value: "planner", label: "Planner" },
    { value: "board", label: "Manual" },
]

export const ModeToggle = () => {
    const { view, changeView } = useBoard()
    // The switch shows the new mode at once and the board view renders in a
    // transition: rendering it first held the indicator still until its slide
    // was nearly over.
    const [shownView, showView] = useOptimistic(view)

    const handleValueChange = (details: SegmentGroup.ValueChangeDetails) => {
        const nextView = details.value as BoardView
        startTransition(() => {
            showView(nextView)
            changeView(nextView)
        })
    }

    return (
        <SegmentGroup.Root
            layout="fill"
            value={shownView}
            aria-label="Board mode"
            onValueChange={handleValueChange}
        >
            <SegmentGroup.Indicator
                css={{
                    "--transition-duration": "durations.moderate",
                    "--transition-timing-function": "easings.ease-in-out",
                    _motionReduce: { "--transition-duration": "0s" },
                }}
            />

            <SegmentGroup.Items items={modes} />
        </SegmentGroup.Root>
    )
}
