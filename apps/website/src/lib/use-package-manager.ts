'use client'

import { useSyncExternalStore } from 'react'

import { packageManagers, type PackageManager } from './package-manager'

const KEY = 'package-manager'
const DEFAULT: PackageManager = 'pnpm'
const listeners = new Set<() => void>()

function read(): PackageManager {
  try {
    const v = localStorage.getItem(KEY)
    return packageManagers.includes(v as PackageManager) ? (v as PackageManager) : DEFAULT
  } catch {
    return DEFAULT
  }
}

export function choosePackageManager(pm: PackageManager) {
  try {
    localStorage.setItem(KEY, pm)
  } catch {
    // storage blocked: the choice lasts until reload
  }
  current = pm
  listeners.forEach(l => l())
}

let current: PackageManager | null = null

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      current = read()
      cb()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

/** One choice for every command on the site, remembered across pages and tabs. */
export function usePackageManager() {
  return useSyncExternalStore(
    subscribe,
    () => (current ??= read()),
    () => DEFAULT,
  )
}

