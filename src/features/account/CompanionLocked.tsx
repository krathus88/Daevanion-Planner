import { Box } from "@chakra-ui/react"
import { Tooltip } from "@ui/tooltip"
import { useContext, type ReactNode } from "react"
import { LockedReasonContext } from "./companionLockedContext"

type CompanionLockedProps = {
    locked: boolean
    children: ReactNode
}

// A control the companion app fills (tracker, pets, crafting bag counts):
// takes no input (inert) once it has sent game data, running or not. Hovering
// it says why.
export const CompanionLocked = ({ locked, children }: CompanionLockedProps) => {
    const reason = useContext(LockedReasonContext)

    if (!locked) {
        return children
    }

    return (
        <Tooltip content={reason} openDelay={300}>
            <Box inert>{children}</Box>
        </Tooltip>
    )
}
