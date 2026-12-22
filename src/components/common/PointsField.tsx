import { Field } from "@chakra-ui/react"
import type { ChangeEvent } from "react"
import { IconImage } from "./IconImage"
import { WholeNumberInput } from "./WholeNumberInput"

type PointsFieldProps = {
    value: number
    label: string
    // The item the points come from, shown before the label.
    icon?: string
    disabled?: boolean
    onChange: (value: number) => void
}

export const PointsField = ({
    value,
    label,
    icon,
    disabled,
    onChange,
}: PointsFieldProps) => {
    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const next = Number(event.target.value)

        onChange(Number.isFinite(next) ? Math.max(0, Math.floor(next)) : 0)
    }

    return (
        <Field.Root orientation="horizontal" gap="3">
            <Field.Label gap="1.5" fontSize="sm">
                <IconImage icon={icon} />

                {label}
            </Field.Label>

            <WholeNumberInput
                size="sm"
                value={value}
                w="24"
                textAlign="right"
                disabled={disabled}
                onChange={handleChange}
            />
        </Field.Root>
    )
}
