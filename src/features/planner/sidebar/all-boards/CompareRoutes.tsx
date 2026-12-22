import { Text } from "@chakra-ui/react"
import { Fragment } from "react"
import {
    ALL_BOARDS_STAT_IDS,
    BOARD_NAMES,
    MAIN_BOARD_IDS,
    type AllBoardsStatId,
} from "@config/boards"
import { useStatBoardSettings } from "@planner/hooks/useStatBoardSettings"
import type { SharedAllocationState } from "@planner/hooks/useSharedAllocation"
import { Section } from "@common/Section"
import { Term } from "@common/Term"
import { BudgetGroup } from "./BudgetGroup"
import { RouteSelectRow } from "./RouteSelectRow"

// Each stat board's allocated figure in its own color.
const STAT_COLORS = {
    ariel: "board.arielActive",
    marchutan: "board.marchutanActive",
} as const satisfies Record<AllBoardsStatId, string>

type CompareRoutesProps = {
    classId: string
    allocation: SharedAllocationState
    open: boolean
    onOpenChange: (open: boolean) => void
}

export const CompareRoutes = ({
    classId,
    allocation,
    open,
    onOpenChange,
}: CompareRoutesProps) => {
    const ariel = useStatBoardSettings(classId, "ariel")
    const marchutan = useStatBoardSettings(classId, "marchutan")

    const statPoints: Record<AllBoardsStatId, number> = {
        ariel: ariel.settings.points,
        marchutan: marchutan.settings.points,
    }
    const isSharedOver = allocation.remainingPoints < 0

    return (
        <Section
            aside={
                <Text color="app.muted" fontSize="xs" fontWeight="normal">
                    <Text
                        as="span"
                        color={isSharedOver ? "app.danger" : undefined}
                    >
                        {allocation.allocatedPoints} / {allocation.totalPoints}
                    </Text>
                    {ALL_BOARDS_STAT_IDS.map((board) => {
                        const allocated = allocation.snapshot.routeCosts[board]
                        const isOver = allocated > statPoints[board]

                        return (
                            <Fragment key={board}>
                                {" · "}
                                <Text
                                    as="span"
                                    color={
                                        isOver
                                            ? "app.danger"
                                            : STAT_COLORS[board]
                                    }
                                    title={`${BOARD_NAMES[board]} points allocated`}
                                >
                                    {allocated} / {statPoints[board]}
                                </Text>
                            </Fragment>
                        )
                    })}
                </Text>
            }
            open={open}
            title="Compare saved routes"
            onOpenChange={onOpenChange}
        >
            <Text textStyle="hint">
                Pick a route to load it onto that board.{" "}
                <Term>Optimize all boards</Term> replaces these.
            </Text>

            <BudgetGroup
                title="Shared points"
                allocated={allocation.allocatedPoints}
                total={allocation.totalPoints}
            >
                {MAIN_BOARD_IDS.map((layout) => (
                    <RouteSelectRow
                        key={layout}
                        layout={layout}
                        options={allocation.snapshot.planners[layout]}
                        value={allocation.snapshot.selected[layout]}
                        onChange={allocation.selectRoute}
                    />
                ))}
            </BudgetGroup>

            {ALL_BOARDS_STAT_IDS.map((board) => (
                <BudgetGroup
                    key={board}
                    title={`${BOARD_NAMES[board]} points`}
                    allocated={allocation.snapshot.routeCosts[board]}
                    total={statPoints[board]}
                >
                    <RouteSelectRow
                        layout={board}
                        options={allocation.snapshot.planners[board]}
                        value={allocation.snapshot.selected[board]}
                        onChange={allocation.selectRoute}
                    />
                </BudgetGroup>
            ))}
        </Section>
    )
}
