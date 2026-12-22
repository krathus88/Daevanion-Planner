import { Box, Flex, type FlexProps } from "@chakra-ui/react"
import { useRef } from "react"
import { GlowDot } from "@common/GlowDot"
import { NavTab } from "@common/NavTab"
import { useCurrentLinkRect } from "@common/useCurrentLinkRect"
import { Link as RouterLink } from "@tanstack/react-router"
import { useShareRequestCount } from "@tracker/hooks/useShareRequestCount"
import type { SitePage } from "./sitePage"

type PageNavProps = FlexProps & {
    currentPage: SitePage | null
}

// The planner has no tab: the logo beside these links opens it.
export const PageNav = ({ currentPage, ...props }: PageNavProps) => {
    const shareRequests = useShareRequestCount()
    // The yellow bar slides from page to page and fades out on the planner.
    const navRef = useRef<HTMLDivElement>(null)
    const bar = useCurrentLinkRect(navRef, currentPage)

    return (
        <Flex
            ref={navRef}
            as="nav"
            pos="relative"
            alignSelf="stretch"
            gap="1"
            aria-label="Site"
            {...props}
        >
            {bar.rect && (
                <Box
                    pos="absolute"
                    top="0"
                    left="0"
                    h="0.5"
                    bg="app.accent"
                    opacity={bar.isShown ? undefined : "hidden"}
                    transitionProperty="slide"
                    transitionDuration="moderate"
                    transitionTimingFunction="ease-in-out"
                    pointerEvents="none"
                    aria-hidden
                    _motionReduce={{ transitionProperty: "none" }}
                    style={{
                        width: bar.rect.width,
                        transform: `translate(${bar.rect.x}px, ${bar.rect.y + bar.rect.height - 2}px)`,
                    }}
                />
            )}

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

            <NavTab isActive={currentPage === "pets"}>
                <RouterLink
                    to="/pets"
                    aria-current={currentPage === "pets" ? "page" : undefined}
                >
                    Pets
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
