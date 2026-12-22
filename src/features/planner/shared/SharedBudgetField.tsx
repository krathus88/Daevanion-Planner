import { Flex, Text } from "@chakra-ui/react"
import { BOARD_NAMES, isMainBoard } from "@config/boards"
import { POINT_ICONS } from "@planner/config/pointIcons"
import { useBoard } from "@planner/context/boardContext"
import { PointsField } from "@common/PointsField"

export const SharedBudgetField = ({ disabled }: { disabled?: boolean }) => {
    const { layoutName, budget } = useBoard()

    if (!isMainBoard(layoutName)) {
        return (
            <PointsField
                label={`${BOARD_NAMES[layoutName]} points`}
                value={budget.totalPoints}
                icon={POINT_ICONS[layoutName]}
                disabled={disabled}
                onChange={budget.updateTotalPoints}
            />
        )
    }

    return (
        <Flex flexDir="column" gap="1.5">
            <PointsField
                label="Total points (all boards)"
                value={budget.totalPoints}
                disabled={disabled}
                onChange={budget.updateTotalPoints}
            />

            <Flex justifyContent="space-between" textStyle="caption">
                <Text>Used by other boards · {budget.usedByOtherBoards}</Text>

                <Text>
                    Available here ·{" "}
                    <Text as="span" color="app.fg" fontWeight="semibold">
                        {budget.availablePoints}
                    </Text>
                </Text>
            </Flex>
        </Flex>
    )
}
