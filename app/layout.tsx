import type { Metadata, Viewport } from "next"
import { Public_Sans, Source_Serif_4 } from "next/font/google"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Tabs } from "@/components/tabs"
import "./globals.css"

const sans = Public_Sans({ subsets: ["latin"], variable: "--sans" })
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--serif" })

export const metadata: Metadata = {
  title: { default: "Hukumpedia", template: "%s | Hukumpedia" },
  description: "Cari pasal peraturan Indonesia dan telusuri pasal lain yang berkaitan.",
  icons: { icon: "/logo.png" },
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" }

const theme = `try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
        <a className="skip" href="#isi">Lewati ke isi</a>
        <Header />
        <main id="isi">{children}</main>
        <Footer />
        <Tabs />
      </body>
    </html>
  )
}
