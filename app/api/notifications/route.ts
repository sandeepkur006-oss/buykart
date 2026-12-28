import { NextResponse } from 'next/server'
import { getNotifications } from '@/lib/data'

export const revalidate = 60

/** Admin Panel announcements for the header Notifications drawer. */
export async function GET() {
  const notifications = await getNotifications()
  return NextResponse.json({ notifications, updatedAt: new Date().toISOString() })
}
