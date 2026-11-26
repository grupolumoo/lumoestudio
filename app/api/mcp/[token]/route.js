import { handleMcp } from '@/lib/mcp'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const h = async (req, { params }) => handleMcp(req, (await params).token)
export const POST = h
export const GET = h
export const DELETE = h
export const OPTIONS = h
