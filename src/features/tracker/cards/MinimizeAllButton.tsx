import { Button } from "@chakra-ui/react"
import { LuChevronsDownUp, LuChevronsUpDown } from "react-icons/lu"

type MinimizeAllButtonProps = {
    allMinimized: boolean
    onClick: () => void
}

// Folds every card on a board, or opens them all once all are folded.
export const MinimizeAllButton = ({
    allMinimized,
    onClick,
}: MinimizeAllButtonProps) => {
    return (
        <Button variant="ghost" size="sm" onClick={onClick}>
            {allMinimized ? <LuChevronsUpDown /> : <LuChevronsDownUp />}
            {allMinimized ? "Expand all" : "Minimize all"}
        </Button>
    )
}
