/** @type {import('next').NextConfig} */
const nextConfig = {
  // The search index is read from disk at runtime, so ship it with every server function.
  outputFileTracingRoot: import.meta.dirname,
  outputFileTracingIncludes: { "/**": ["./data/**/*"] },
}

export default nextConfig
