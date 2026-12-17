import { Flex, type FlexProps } from "@chakra-ui/react"
import { GlowDot } from "@common/GlowDot"
import { NavTab } from "@common/NavTab"
import { Link as RouterLink } from "@tanstack/react-router"
import { useShareRequestCount } from "@tracker/hooks/useShareRequestCount"
import type { SitePage } from "./sitePage"

type PageNavProps = FlexProps & {
    currentPage: SitePage | null
}

// The planner has no tab: the logo beside these links opens it.
export const PageNav = ({ currentPage, ...props }: PageNavProps) => {
    const shareRequests = useShareRequestCount()

    return (
        <Flex as="nav" alignSelf="stretch" gap="1" aria-label="Site" {...props}>
            <NavTab isActive={currentPage === "pets"}>
                <RouterLink
                    to="/pets"
                    aria-current={currentPage === "pets" ? "page" : undefined}
                >
                    Pets
                </RouterLink>
            </NavTab>

            <NavTab isActive={currentPage === "tracker"}>
                <RouterLink
                    to="/tracker"
                    aria-current={
                        currentPage === "tracker" ? "page" : undefined
                    }
                    aria-label={
                        shareRequests > 0
                            ? "Tracker, sharing requests waiting"
                            : undefined
                    }
                >
                    Tracker
                    {shareRequests > 0 && <GlowDot />}
                </RouterLink>
            </NavTab>

            <NavTab isActive={currentPage === "crafting"}>
                <RouterLink
                    to="/crafting"
                    aria-current={
                        currentPage === "crafting" ? "page" : undefined
                    }
                >
                    Crafting
                </RouterLink>
            </NavTab>

            <NavTab isActive={currentPage === "timers"}>
                <RouterLink
                    to="/timers"
                    aria-current={currentPage === "timers" ? "page" : undefined}
                >
                    Timers
                </RouterLink>
            </NavTab>
        </Flex>
    )
}
