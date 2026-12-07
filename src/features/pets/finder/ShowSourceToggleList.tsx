import type { ShopSourceId } from "@pets/config/shopSources"
import { ShopSourceToggle } from "@pets/shop/ShopSourceToggle"

type ShowSourceToggleListProps = {
    sources: readonly ShopSourceId[]
    shownSources: ShopSourceId[]
    counts: Record<ShopSourceId, number>
    onChange: (source: ShopSourceId, shown: boolean) => void
}

// Some of the gear menu's "Show only" chips (the Shop check's sources), each
// with how many pets the other filters leave there.
export const ShowSourceToggleList = ({
    sources,
    shownSources,
    counts,
    onChange,
}: ShowSourceToggleListProps) => {
    return sources.map((source) => (
        <ShopSourceToggle
            key={source}
            source={source}
            picked={shownSources.includes(source)}
            count={counts[source]}
            onChange={onChange}
        />
    ))
}
