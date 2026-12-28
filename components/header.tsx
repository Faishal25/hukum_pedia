"use client"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Moon, Sun } from "lucide-react"

const NAV = [["/search-result", "Pencarian"], ["/peraturan", "Peraturan"], ["/history", "Tersimpan"], ["/about", "Tentang"]]

export function Header() {
  const path = usePathname()
  const toggle = () => {
    const el = document.documentElement
    const dark = el.dataset.theme ? el.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches
    el.dataset.theme = dark ? "light" : "dark"
    try { localStorage.setItem("theme", el.dataset.theme) } catch {}
  }
  return (
    <header className="top">
      <div className="wrap">
        <Link href="/" className="brand"><Image src="/logo.png" alt="" width={36} height={36} priority />Hukumpedia</Link>
        <nav aria-label="Utama">
          {NAV.map(([href, label]) => <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}>{label}</Link>)}
        </nav>
        <button className="icon" onClick={toggle} aria-label="Ganti mode terang atau gelap"><Sun className="sun" size={19} /><Moon className="moon" size={19} /></button>
      </div>
    </header>
  )
}
