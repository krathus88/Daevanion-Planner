import { signIn } from "@account/auth"
import { Button, Flex, Icon, Text } from "@chakra-ui/react"
import { FaDiscord } from "react-icons/fa6"

// Sharing goes by Discord account, so it needs a login.
export const SharingSignIn = () => {
    const handleSignIn = () => {
        void signIn()
    }

    return (
        <Flex flexDir="column" alignItems="flex-start" gap="2">
            <Text textStyle="hint">
                Log in with Discord to see other members&apos; characters or
                share yours.
            </Text>

            <Button variant="secondary" size="sm" onClick={handleSignIn}>
                <Icon>
                    <FaDiscord />
                </Icon>
                Log in with Discord
            </Button>
        </Flex>
    )
}
