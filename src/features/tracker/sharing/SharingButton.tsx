import { Badge, Button } from "@chakra-ui/react"
import { LuShare2 } from "react-icons/lu"

type SharingButtonProps = {
    // Requests waiting for the user's answer.
    requestCount: number
    onClick: () => void
}

export const SharingButton = ({
    requestCount,
    onClick,
}: SharingButtonProps) => {
    return (
        <Button
            variant="secondary"
            size="sm"
            aria-label={
                requestCount > 0
                    ? `Sharing, ${requestCount} waiting for your answer`
                    : undefined
            }
            onClick={onClick}
        >
            <LuShare2 />
            Sharing
            {requestCount > 0 && (
                <Badge size="xs" variant="solid" colorPalette="yellow">
                    {requestCount}
                </Badge>
            )}
        </Button>
    )
}
