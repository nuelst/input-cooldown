'use client'

import { Drawer } from '@base-ui/react/drawer'
import { AlignLeft, X } from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'

import { springs } from '@/lib/motion'

import { TocList, useHeadings } from './toc'

/**
 * The page's table of contents below `xl`, where there's no side ruler: a pill
 * at the bottom shows the current section and opens a bottom sheet.
 */
export function TocSheet() {
  const t = useTranslations('docs')
  const { headings, activeId, navigateTo } = useHeadings()
  const [open, setOpen] = useState(false)
  // Scroll once the sheet has closed: the page is scroll-locked while it's open
  const pendingRef = useRef<string | null>(null)

  if (headings.length === 0) return null
  const current = headings.find(h => h.id === activeId)

  return (
    <Drawer.Root
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={isOpen => {
        if (isOpen || !pendingRef.current) return
        navigateTo(pendingRef.current)
        pendingRef.current = null
      }}
    >
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-4 xl:hidden">
        <Drawer.Trigger
          render={
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={springs.reveal}
            />
          }
          className="pointer-events-auto flex h-10 max-w-full items-center gap-2 rounded-full border border-line bg-bg/90 px-4 text-[13px] text-muted shadow-lg shadow-black/5 backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <AlignLeft className="size-3.5 shrink-0 text-faint" aria-hidden />
          <span className="sr-only">{t('onThisPage')}: </span>
          {current ? (
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="tabular-nums opacity-70">{current.index}</span>
              <span className="truncate">{current.text}</span>
            </span>
          ) : (
            <span>{t('onThisPage')}</span>
          )}
        </Drawer.Trigger>
      </div>

      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-40 bg-black opacity-[calc(0.4*(1-var(--drawer-swipe-progress)))] transition-opacity duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0" />
        <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
          <Drawer.Popup className="-mb-[3rem] flex max-h-[calc(75dvh+3rem)] w-full max-w-xl flex-col rounded-t-2xl border border-b-0 border-line bg-bg pb-[calc(env(safe-area-inset-bottom,0px)+3rem)] text-fg outline-none [transform:translateY(var(--drawer-swipe-movement-y))] transition-transform duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:[transform:translateY(calc(100%-3rem+2px))] data-starting-style:[transform:translateY(calc(100%-3rem+2px))] data-swiping:select-none">
            <div aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line-strong" />
            <div className="flex shrink-0 items-center justify-between px-5 pt-2 pb-3">
              <Drawer.Title className="flex items-center gap-2 text-[14px] font-medium">
                <AlignLeft className="size-3.5" aria-hidden />
                {t('onThisPage')}
              </Drawer.Title>
              <Drawer.Close
                aria-label={t('closeToc')}
                className="grid size-8 place-items-center rounded-full text-faint transition-colors hover:text-fg"
              >
                <X className="size-4" aria-hidden />
              </Drawer.Close>
            </div>
            <Drawer.Content className="flex min-h-0 flex-col">
              <TocList
                headings={headings}
                activeId={activeId}
                onNavigate={(event, id) => {
                  event.preventDefault()
                  pendingRef.current = id
                  setOpen(false)
                }}
                rowHeight={40}
                linkClassName="text-sm"
                className="no-scrollbar mx-5 mb-2 min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain"
              />
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
