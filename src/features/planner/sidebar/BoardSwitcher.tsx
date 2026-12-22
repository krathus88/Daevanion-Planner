import { Box, Flex, type FlexProps } from "@chakra-ui/react"
import { useRef } from "react"
import { BOARD_IDS, isMainBoard, type BoardId } from "@config/boards"
import { getRouteApi } from "@tanstack/react-router"
import {
    useCurrentLinkRect,
    type LinkRectMemory,
} from "@common/useCurrentLinkRect"
import { BoardSwitcherLink } from "./BoardSwitcherLink"

const route = getRouteApi("/planner/$classId/$layout")

// Seven boards don't fit one row: the main boards, then the stat boards.
const ROWS = [
    BOARD_IDS.filter((board) => isMainBoard(board)),
    BOARD_IDS.filter((board) => !isMainBoard(board)),
]

// Each board mounts its own switcher, so the highlight remembers where it
// was and slides on from there.
const highlightMemory: LinkRectMemory = { rect: null }

type BoardSwitcherProps = FlexProps & {
    // Boards whose game check found gaps that haven't been looked at yet.
    warnings?: readonly BoardId[]
}

export const BoardSwitcher = ({ warnings, ...props }: BoardSwitcherProps) => {
    const { classId, layout } = route.useParams()

    const navRef = useRef<HTMLDivElement>(null)
    const highlight = useCurrentLinkRect(navRef, layout, highlightMemory)
    // Always a board open: the remembered spot shows until it's measured.
    const activeRect = highlight.rect

    return (
        <Flex
            ref={navRef}
            as="nav"
            pos="relative"
            flexDir="column"
            p="1"
            gap="1"
            layerStyle="inset"
            borderRadius="lg"
            aria-label="Select board"
            {...props}
        >
            {activeRect && (
                <Box
                    pos="absolute"
                    top="0"
                    left="0"
                    bg="app.raised"
                    borderRadius="md"
                    boxShadow="insetRing"
                    transitionProperty="slide"
                    transitionDuration="moderate"
                    transitionTimingFunction="ease-in-out"
                    pointerEvents="none"
                    aria-hidden
                    _motionReduce={{ transitionProperty: "none" }}
                    style={{
                        width: activeRect.width,
                        height: activeRect.height,
                        transform: `translate(${activeRect.x}px, ${activeRect.y}px)`,
                    }}
                />
            )}

            {ROWS.map((row) => (
                <Flex key={row[0]} gap="1">
                    {row.map((layoutName) => (
                        <BoardSwitcherLink
                            key={layoutName}
                            classId={classId}
                            layout={layoutName}
                            isActive={layoutName === layout}
                            hasWarning={warnings?.includes(layoutName) ?? false}
                        />
                    ))}
                </Flex>
            ))}
        </Flex>
    )
}
