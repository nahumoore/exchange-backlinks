"use client"

import { useEffect } from "react"

import { recordFirstTouch } from "@/lib/first-touch"

/** Stores the visitor's first referrer/UTMs so signup can attribute them. */
export function FirstTouchTracker() {
  useEffect(() => {
    recordFirstTouch()
  }, [])
  return null
}
