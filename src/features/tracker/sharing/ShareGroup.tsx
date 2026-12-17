import { Flex, Text } from "@chakra-ui/react"
import type { ReactNode } from "react"

type ShareGroupProps = {
    children: ReactNode
    title: string
    hint?: string
}

// One list in the Sharing dialog, under its title.
export const ShareGroup = ({ children, title, hint }: ShareGroupProps) => {
    return (
        <Flex flexDir="column" gap="2">
            <Flex flexDir="column" gap="0.5">
                <Text fontSize="sm" fontWeight="semibold">
                    {title}
                </Text>

                {hint && <Text textStyle="hint">{hint}</Text>}
            </Flex>

            {children}
        </Flex>
    )
}
