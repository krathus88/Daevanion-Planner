import { Button, Checkbox, Flex, Input, Text } from "@chakra-ui/react"
import { isDiscordId } from "@tracker/logic/shareGroups"
import { useState, type FormEvent } from "react"
import { LuSend } from "react-icons/lu"
import { SHARE_REQUEST_MESSAGES } from "./shareMessages"
import { requestTrackerShare, type ShareRequestResult } from "./trackerShares"

// Asks to see another member's characters by their Discord id, with the
// user's own on offer or not; they get the request to accept (one way or
// both ways) or decline.
export const ShareRequestForm = () => {
    const [text, setText] = useState("")
    const [offer, setOffer] = useState(false)
    const [sending, setSending] = useState(false)
    const [result, setResult] = useState<ShareRequestResult | null>(null)

    const handleChange = (event: FormEvent<HTMLInputElement>) => {
        setText(event.currentTarget.value)
        setResult(null)
    }

    const handleOfferChange = (details: Checkbox.CheckedChangeDetails) => {
        setOffer(details.checked === true)
    }

    const send = async () => {
        setSending(true)

        const next = await requestTrackerShare(text, offer)

        setSending(false)
        setResult(next)

        if (SHARE_REQUEST_MESSAGES[next].ok) {
            setText("")
        }
    }

    const handleSubmit = (event: FormEvent<HTMLDivElement>) => {
        event.preventDefault()
        void send()
    }

    const valid = isDiscordId(text)
    const message = result === null ? null : SHARE_REQUEST_MESSAGES[result]

    return (
        <Flex as="form" flexDir="column" gap="1.5" onSubmit={handleSubmit}>
            <Flex gap="2">
                <Input
                    size="sm"
                    flex="1"
                    value={text}
                    inputMode="numeric"
                    placeholder="Their Discord id"
                    aria-label="Discord id of the member whose characters to see"
                    onChange={handleChange}
                />

                <Button
                    variant="secondary"
                    size="sm"
                    type="submit"
                    disabled={!valid}
                    loading={sending}
                >
                    <LuSend />
                    Ask
                </Button>
            </Flex>

            <Checkbox.Root
                size="sm"
                checked={offer}
                onCheckedChange={handleOfferChange}
            >
                <Checkbox.HiddenInput />

                <Checkbox.Control />

                <Checkbox.Label>
                    Share mine too: they see yours if they accept both ways
                </Checkbox.Label>
            </Checkbox.Root>

            {message && (
                <Text
                    textStyle="caption"
                    color={message.ok ? "app.success" : "app.danger"}
                    role="status"
                >
                    {message.text}
                </Text>
            )}
        </Flex>
    )
}
