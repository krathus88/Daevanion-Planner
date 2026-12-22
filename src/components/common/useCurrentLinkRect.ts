import { useLayoutEffect, useState, type RefObject } from "react"

// Where a nav's current link sits, relative to the nav (which must be
// positioned, so it is the link's offsetParent).
export type LinkRect = { x: number; y: number; width: number; height: number }

// Keeps the last spot across mounts, for a nav that remounts on every switch.
export type LinkRectMemory = { rect: LinkRect | null }

const measure = (nav: HTMLElement) => {
    const link = nav.querySelector<HTMLElement>('[aria-current="page"]')
    if (!link) {
        return null
    }

    return {
        x: link.offsetLeft,
        y: link.offsetTop,
        width: link.offsetWidth,
        height: link.offsetHeight,
    }
}

// The current link's ([aria-current="page"]) place, for a highlight that slides
// to it. Measured again when `current` changes or the nav resizes (a new
// observer reports once right away). With no current link the last place
// stays and `isShown` turns false, so the highlight can fade out where it was.
export const useCurrentLinkRect = (
    navRef: RefObject<HTMLElement | null>,
    current: unknown,
    memory?: LinkRectMemory,
) => {
    const [rect, setRect] = useState<LinkRect | null>(memory?.rect ?? null)
    const [isShown, setIsShown] = useState(false)

    useLayoutEffect(() => {
        const nav = navRef.current
        if (!nav) {
            return
        }

        const observer = new ResizeObserver(() => {
            const next = measure(nav)
            setIsShown(next !== null)
            if (next) {
                setRect(next)
                if (memory) {
                    memory.rect = next
                }
            }
        })
        observer.observe(nav)

        return () => observer.disconnect()
    }, [navRef, current, memory])

    return { rect: rect, isShown: isShown }
}
