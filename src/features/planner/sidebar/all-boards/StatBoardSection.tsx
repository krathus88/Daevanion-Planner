import { Text } from "@chakra-ui/react"
import { useState } from "react"
import { BOARD_NAMES, type AllBoardsStatId } from "@config/boards"
import { POINT_ICONS } from "@planner/config/pointIcons"
import { useStatBoardSettings } from "@planner/hooks/useStatBoardSettings"
import {
    readPrioritiesOpen,
    writePrioritiesOpen,
} from "@planner/storage/prioritiesOpen"
import { PointsField } from "@common/PointsField"
import { Section } from "@common/Section"
import { Term } from "@common/Term"
import { StatBoardPriorities } from "../priorities/StatBoardPriorities"

type StatBoardSectionProps = {
    classId: string
    board: AllBoardsStatId
}

// A stat board All boards plans on its own points: Ariel or Marchutan.
export const StatBoardSection = ({ classId, board }: StatBoardSectionProps) => {
    const { settings, update } = useStatBoardSettings(classId, board)

    const [isOpen, setIsOpen] = useState(() => readPrioritiesOpen(board))

    const name = BOARD_NAMES[board]

    const handleOpenChange = (open: boolean) => {
        setIsOpen(open)
        writePrioritiesOpen(board, open)
    }

    const handlePointsChange = (points: number) => {
        update({ ...settings, points: points })
    }

    return (
        <Section
            title={name}
            variant="featured"
            open={isOpen}
            onOpenChange={handleOpenChange}
        >
            <Text textStyle="hint">
                <Term>{name}</Term> has its own points (
                <Term>Daevanion Crystal: {name}</Term>).
            </Text>

            <PointsField
                label={`${name} points`}
                value={settings.points}
                icon={POINT_ICONS[board]}
                onChange={handlePointsChange}
            />

            <StatBoardPriorities classId={classId} board={board} />
        </Section>
    )
}
