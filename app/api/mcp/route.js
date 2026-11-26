import { handleMcp } from '@/lib/mcp'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export const POST = (req) => handleMcp(req)
export const GET = (req) => handleMcp(req)
export const DELETE = (req) => handleMcp(req)
export const OPTIONS = (req) => handleMcp(req)
