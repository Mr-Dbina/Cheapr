import { auth } from '@/lib/auth/server'

const off = () => new Response('Sign-in is not set up here', { status: 404 })
const handler = auth?.handler()

export const GET = handler?.GET ?? off
export const POST = handler?.POST ?? off
export const PUT = handler?.PUT ?? off
export const DELETE = handler?.DELETE ?? off
export const PATCH = handler?.PATCH ?? off
