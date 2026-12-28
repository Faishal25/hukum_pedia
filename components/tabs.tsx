"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bookmark, BookOpen, House, Info, Search } from "lucide-react"
import { readSaved, SAVED_EVENT } from "@/lib/store"

const TABS = [
  { href: "/", label: "Beranda", Icon: House, on: /^\/$/ },
  { href: "/search-result", label: "Cari", Icon: Search, on: /^\/search-result/ },
  { href: "/peraturan", label: "Peraturan", Icon: BookOpen, on: /^\/peraturan/ },
  { href: "/history", label: "Tersimpan", Icon: Bookmark, on: /^\/history/ },
  { href: "/about", label: "Tentang", Icon: Info, on: /^\/about/ },
]

/** Phone navigation, within reach of the thumb. */
export function Tabs() {
  const path = usePathname()
  const [saved, setSaved] = useState(0)
  useEffect(() => {
    const count = () => setSaved(readSaved().length)
    count()
    addEventListener(SAVED_EVENT, count)
    addEventListener("storage", count)
    return () => { removeEventListener(SAVED_EVENT, count); removeEventListener("storage", count) }
  }, [])
  return (
    <nav className="tabs" aria-label="Menu bawah">
      {TABS.map(({ href, label, Icon, on }) => (
        <Link key={href} href={href} aria-current={on.test(path) ? "page" : undefined}>
          <span><Icon size={21} aria-hidden />{href === "/history" && saved > 0 && <b key={saved} aria-label={`${saved} pasal`}>{saved}</b>}</span>{label}
        </Link>
      ))}
    </nav>
  )
}
