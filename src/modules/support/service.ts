import { cookies } from "next/headers";
import { NotificationType, TicketStatus } from "@prisma/client";
import { prisma, isMockMode } from "@/lib/prisma";
import { dispatchMultiChannelNotification } from "@/modules/notifications/service";

export * from "./constants";

export interface SupportTicketItem {
  id: string;
  bookingId: string;
  userId: string;
  category: string;
  subject: string;
  description: string;
  status: TicketStatus;
  createdAt: string;
}

export interface CreateSupportTicketInput {
  bookingId: string;
  userId: string;
  category: string;
  subject: string;
  description: string;
  bookingNumber?: string;
  phone?: string;
  email?: string | null;
}

const MOCK_TICKETS_COOKIE = "loc_mock_support_tickets";
const mockTicketsMemoryStore: SupportTicketItem[] = [];

function readMockTickets(): SupportTicketItem[] {
  try {
    const raw = cookies().get(MOCK_TICKETS_COOKIE)?.value;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SupportTicketItem[]) : [];
  } catch {
    return mockTicketsMemoryStore;
  }
}

function appendMockTicket(ticket: SupportTicketItem): void {
  try {
    const cookieStore = cookies();
    const existing = readMockTickets();
    const updated = [ticket, ...existing].slice(0, 20);
    cookieStore.set(MOCK_TICKETS_COOKIE, JSON.stringify(updated), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  } catch {
    mockTicketsMemoryStore.unshift(ticket);
  }
}

/**
 * Retrieve support tickets submitted for a specific booking.
 */
export async function getSupportTicketsForBooking(
  bookingId: string,
  userId?: string | null
): Promise<SupportTicketItem[]> {
  if (!bookingId) return [];

  if (isMockMode) {
    return readMockTickets().filter(
      (t) => t.bookingId === bookingId && (!userId || t.userId === userId)
    );
  }

  try {
    const tickets = await prisma.supportTicket.findMany({
      where: {
        bookingId,
        ...(userId ? { userId } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    return tickets.map((t) => ({
      id: t.id,
      bookingId: t.bookingId,
      userId: t.userId,
      category: t.category,
      subject: t.subject,
      description: t.description,
      status: t.status,
      createdAt: t.createdAt.toISOString(),
    }));
  } catch (err) {
    console.warn("DB getSupportTicketsForBooking failed, using fallback:", (err as Error).message);
    return readMockTickets().filter((t) => t.bookingId === bookingId);
  }
}

/**
 * Create a support/issue ticket for a booking and send confirmation notification.
 */
export async function createSupportTicket(
  input: CreateSupportTicketInput
): Promise<{ success: boolean; ticket?: SupportTicketItem; error?: string }> {
  const { bookingId, userId, category, subject, description, bookingNumber, phone, email } = input;

  if (!bookingId || !userId || !subject.trim() || description.trim().length < 10) {
    return {
      success: false,
      error: "Please provide a clear subject and at least 10 characters describing the issue.",
    };
  }

  const trimmedSubject = subject.trim();
  const trimmedDescription = description.trim();
  const refLabel = bookingNumber ? `#${bookingNumber}` : bookingId;

  if (isMockMode) {
    const ticket: SupportTicketItem = {
      id: `TKT-${Date.now().toString().slice(-6)}`,
      bookingId,
      userId,
      category,
      subject: trimmedSubject,
      description: trimmedDescription,
      status: TicketStatus.OPEN,
      createdAt: new Date().toISOString(),
    };
    appendMockTicket(ticket);

    await dispatchMultiChannelNotification({
      userId,
      phone,
      email: email || undefined,
      title: `Support Ticket ${ticket.id} Received`,
      message: `We received your issue for booking ${refLabel}: "${trimmedSubject}". Our Noida support team will respond within 2 hours.`,
      type: NotificationType.SYSTEM,
      link: `/bookings/${bookingId}`,
    });

    return { success: true, ticket };
  }

  try {
    const created = await prisma.supportTicket.create({
      data: {
        bookingId,
        userId,
        category,
        subject: trimmedSubject,
        description: trimmedDescription,
        status: TicketStatus.OPEN,
      },
    });

    const ticket: SupportTicketItem = {
      id: created.id,
      bookingId: created.bookingId,
      userId: created.userId,
      category: created.category,
      subject: created.subject,
      description: created.description,
      status: created.status,
      createdAt: created.createdAt.toISOString(),
    };

    await dispatchMultiChannelNotification({
      userId,
      phone,
      email: email || undefined,
      title: `Support Ticket Raised`,
      message: `We received your report for booking ${refLabel}: "${trimmedSubject}". Our support team will follow up shortly.`,
      type: NotificationType.SYSTEM,
      link: `/bookings/${bookingId}`,
    });

    return { success: true, ticket };
  } catch (err) {
    console.warn("DB createSupportTicket failed, using fallback:", (err as Error).message);
    const ticket: SupportTicketItem = {
      id: `TKT-${Date.now().toString().slice(-6)}`,
      bookingId,
      userId,
      category,
      subject: trimmedSubject,
      description: trimmedDescription,
      status: TicketStatus.OPEN,
      createdAt: new Date().toISOString(),
    };
    appendMockTicket(ticket);
    return { success: true, ticket };
  }
}
