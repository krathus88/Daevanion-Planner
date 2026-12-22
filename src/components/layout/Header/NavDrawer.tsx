import { AccountSection } from "@account/AccountSection"
import { useAuth } from "@account/hooks/useAuth"
import {
    chakra,
    Drawer,
    Flex,
    IconButton,
    Portal,
    useBreakpointValue,
    type HTMLChakraProps,
} from "@chakra-ui/react"
import type { PlannerLocation } from "@planner/storage/plannerLocation"
import { GlowDot } from "@common/GlowDot"
import { Link as RouterLink } from "@tanstack/react-router"
import { useShareRequestCount } from "@tracker/hooks/useShareRequestCount"
import { useState } from "react"
import { LuMenu, LuX } from "react-icons/lu"
import { BrandMark } from "./BrandMark"
import { NavDrawerLink } from "./NavDrawerLink"
import type { SitePage } from "./sitePage"

type NavDrawerProps = HTMLChakraProps<"button"> & {
    currentPage: SitePage | null
    plannerLocation: PlannerLocation
}

export const NavDrawer = ({
    currentPage,
    plannerLocation,
    ...props
}: NavDrawerProps) => {
    const auth = useAuth()
    const shareRequests = useShareRequestCount()
    const isPhone =
        useBreakpointValue({ base: true, md: false }, { ssr: false }) ?? false
    const [open, setOpen] = useState(false)
    const [shownRefusal, setShownRefusal] = useState(false)

    const loginRefused = auth.status === "signedOut" && auth.error !== null

    // Opens by itself on phones to say why a Discord login was refused.
    if (loginRefused && isPhone && !shownRefusal) {
        setShownRefusal(true)
        setOpen(true)
    }

    const handleOpenChange = (details: Drawer.OpenChangeDetails) => {
        setOpen(details.open)
    }

    const handleNavigate = () => {
        setOpen(false)
    }

    return (
        <Drawer.Root
            size="xs"
            placement="start"
            open={open}
            onOpenChange={handleOpenChange}
        >
            <Drawer.Trigger asChild>
                <chakra.button
                    pe="2"
                    display="flex"
                    alignItems="center"
                    gap="1"
                    borderRadius="md"
                    textAlign="start"
                    cursor="button"
                    transitionProperty="common"
                    transitionDuration="fast"
                    _hover={{ bg: "app.hover" }}
                    aria-label="Open menu"
                    {...props}
                >
                    <Flex
                        pos="relative"
                        boxSize="8"
                        flexShrink="0"
                        alignItems="center"
                        justifyContent="center"
                    >
                        <LuMenu />

                        {/* Sharing requests wait on the Tracker page. */}
                        {shareRequests > 0 && (
                            <Flex pos="absolute" top="1" right="1">
                                <GlowDot />
                            </Flex>
                        )}
                    </Flex>

                    <BrandMark />
                </chakra.button>
            </Drawer.Trigger>

            <Portal>
                <Drawer.Backdrop />

                <Drawer.Positioner>
                    <Drawer.Content bg="app.panel">
                        <Drawer.Header
                            alignItems="center"
                            justifyContent="space-between"
                        >
                            <BrandMark />

                            <Drawer.CloseTrigger asChild pos="static">
                                <IconButton
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Close menu"
                                >
                                    <LuX />
                                </IconButton>
                            </Drawer.CloseTrigger>
                        </Drawer.Header>

                        <Drawer.Body>
                            <Flex
                                as="nav"
                                flexDir="column"
                                gap="1"
                                aria-label="Site"
                            >
                                <NavDrawerLink
                                    isActive={currentPage === "planner"}
                                    onNavigate={handleNavigate}
                                >
                                    <RouterLink
                                        params={plannerLocation}
                                        to="/planner/$classId/$layout"
                                    >
                                        Daevanion Planner
                                    </RouterLink>
                                </NavDrawerLink>

                                <NavDrawerLink
                                    isActive={currentPage === "tracker"}
                                    onNavigate={handleNavigate}
                                >
                                    <RouterLink to="/tracker">
                                        Tracker
                                        {shareRequests > 0 && <GlowDot />}
                                    </RouterLink>
                                </NavDrawerLink>

                                <NavDrawerLink
                                    isActive={currentPage === "pets"}
                                    onNavigate={handleNavigate}
                                >
                                    <RouterLink to="/pets">Pets</RouterLink>
                                </NavDrawerLink>

                                <NavDrawerLink
                                    isActive={currentPage === "crafting"}
                                    onNavigate={handleNavigate}
                                >
                                    <RouterLink to="/crafting">
                                        Crafting
                                    </RouterLink>
                                </NavDrawerLink>

                                <NavDrawerLink
                                    isActive={currentPage === "timers"}
                                    onNavigate={handleNavigate}
                                >
                                    <RouterLink to="/timers">Timers</RouterLink>
                                </NavDrawerLink>
                            </Flex>
                        </Drawer.Body>

                        <Drawer.Footer
                            pt="4"
                            borderColor="app.border"
                            borderTopWidth="1px"
                        >
                            <AccountSection />
                        </Drawer.Footer>
                    </Drawer.Content>
                </Drawer.Positioner>
            </Portal>
        </Drawer.Root>
    )
}
