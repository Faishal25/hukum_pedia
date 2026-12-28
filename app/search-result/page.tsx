import type { Metadata } from "next"
import { Suspense } from "react"
import { Results } from "./results"

export const metadata: Metadata = { title: "Pencarian" }
export default function Page() { return <Suspense><Results /></Suspense> }
