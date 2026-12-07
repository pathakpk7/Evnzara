import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: 'demo@evnzara.app' } });
  if (existing) {
    // Ensure client CRM seed exists if upgrading from initial seed
    const org = await prisma.organization.findFirst({ where: { slug: 'aurelia-global' } });
    if (org) {
      // Ensure seeded vendors have portalToken & publicListed for Marketplace + Vendor Portal
      const orgVendors = await prisma.vendor.findMany({ where: { organizationId: org.id } });
      for (let i = 0; i < orgVendors.length; i++) {
        const v = orgVendors[i];
        if (!v.portalToken) {
          await prisma.vendor.update({
            where: { id: v.id },
            data: {
              portalToken: `vp_demo_${i + 1}_${v.category.toLowerCase()}`,
              publicListed: true,
              verified: true,
              serviceDescription: v.serviceDescription || `Verified ${v.category} specialist in ${v.city}.`,
              pricingInfo: v.pricingInfo || 'Custom Event Quote',
            },
          });
        }
      }
      const evSeed = await prisma.event.findFirst({ where: { slug: 'evnzara-horizon-2026' } });
      if (evSeed) {
        const memCount = await prisma.eventMember.count({ where: { eventId: evSeed.id } });
        if (memCount === 0) {
          await prisma.eventMember.createMany({
            data: [
              { eventId: evSeed.id, memberName: 'Aarav Mehta', memberEmail: 'demo@evnzara.app', role: 'LEAD_PLANNER' },
              { eventId: evSeed.id, memberName: 'Riya Kapoor', memberEmail: 'riya@evnzara.app', role: 'COORDINATOR' },
            ],
          });
        }
      }
      const clientCount = await prisma.client.count({ where: { organizationId: org.id } });
      if (clientCount === 0) {
        const client = await prisma.client.create({
          data: {
            organizationId: org.id,
            name: 'Vikramaditya Singhania',
            companyName: 'Meridian Tech Holdings',
            email: 'vikram@meridiantech.in',
            phone: '+91 98201 55440',
            city: 'Mumbai',
            leadStage: 'WON',
            requirements: 'Annual 600-pax Executive Summit + Gala Evening with full AV & VIP hospitality.',
            portalToken: 'cp_meridian_demo_2026',
          },
        });
        const ev = await prisma.event.findFirst({ where: { slug: 'evnzara-horizon-2026' } });
        if (ev) {
          await prisma.event.update({
            where: { id: ev.id },
            data: { clientId: client.id, expectedRevenue: 3100000, eventManagerName: 'Aarav Mehta' },
          });
          await prisma.proposal.create({
            data: {
              clientId: client.id,
              eventId: ev.id,
              title: 'Horizon Summit Turnkey Production Proposal',
              amount: 3100000,
              currency: 'INR',
              status: 'APPROVED',
              summary: 'Includes Jio World halls, 18m LED stage, executive F&B, and digital QR command.',
              respondedAt: new Date(),
            },
          });
          const inv = await prisma.clientInvoice.create({
            data: {
              clientId: client.id,
              eventId: ev.id,
              invoiceNo: 'CLI-EVZ-2026-01',
              title: '50% Production Retainer Invoice',
              amount: 1550000,
              paidAmount: 1550000,
              currency: 'INR',
              status: 'PAID',
            },
          });
          await prisma.clientPayment.create({
            data: {
              clientInvoiceId: inv.id,
              amount: 1550000,
              method: 'BANK_TRANSFER',
              referenceNo: 'NEFT-MRD-88210',
              recordedBy: 'Aarav Mehta',
            },
          });
          await prisma.runOfShowItem.createMany({
            data: [
              {
                eventId: ev.id,
                activity: 'Registration Desks & QR Scanners Live',
                responsiblePerson: 'Riya Kapoor',
                scheduledTime: '08:30 AM',
                status: 'COMPLETED',
                actualCompletionTime: '08:25 AM',
                escalationContact: 'Aarav Mehta',
              },
              {
                eventId: ev.id,
                activity: 'Opening Keynote Audio & LED Cue',
                responsiblePerson: 'Vikram Rao',
                scheduledTime: '10:00 AM',
                status: 'IN_PROGRESS',
                escalationContact: 'Aarav Mehta',
              },
            ],
          });
        }
        await prisma.notification.create({
          data: {
            organizationId: org.id,
            title: 'Proposal Approved by Meridian Tech Holdings',
            message: 'Horizon Summit Turnkey Production Proposal (₹31,00,000) approved via Client Portal.',
            category: 'CLIENT',
            linkHref: '/clients',
          },
        });
        await prisma.auditLog.create({
          data: {
            organizationId: org.id,
            actorName: 'Aarav Mehta',
            action: 'CLIENT_PAYMENT_RECORDED',
            entityType: 'ClientInvoice',
            details: 'Recorded ₹15,50,000 retainer on CLI-EVZ-2026-01',
          },
        });
      }
    }
    console.log('Seed data verified.');
    return;
  }

  const passwordHash = await bcrypt.hash('Evnzara#2026', 10);
  const owner = await prisma.user.create({
    data: {
      name: 'Aarav Mehta',
      email: 'demo@evnzara.app',
      passwordHash,
    },
  });

  const coordinator = await prisma.user.create({
    data: {
      name: 'Riya Kapoor',
      email: 'riya@evnzara.app',
      passwordHash,
    },
  });

  const org = await prisma.organization.create({
    data: {
      name: 'Aurelia Global Events',
      slug: 'aurelia-global',
      country: 'India',
      currency: 'INR',
      plan: 'PROFESSIONAL',
    },
  });

  await prisma.membership.createMany({
    data: [
      { userId: owner.id, organizationId: org.id, role: 'OWNER' },
      { userId: coordinator.id, organizationId: org.id, role: 'COORDINATOR' },
    ],
  });

  await prisma.subscription.create({
    data: {
      organizationId: org.id,
      plan: 'PROFESSIONAL',
      status: 'ACTIVE',
      billingCycle: 'MONTHLY',
      amountInr: 1499,
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.invoice.create({
    data: {
      organizationId: org.id,
      invoiceNo: 'INV-EVZ-2026-001',
      amount: 1499,
      currency: 'INR',
      status: 'PAID',
      description: 'EVNZARA PROFESSIONAL (MONTHLY) Plan',
      paidAt: new Date(),
    },
  });

  const client = await prisma.client.create({
    data: {
      organizationId: org.id,
      name: 'Vikramaditya Singhania',
      companyName: 'Meridian Tech Holdings',
      email: 'vikram@meridiantech.in',
      phone: '+91 98201 55440',
      city: 'Mumbai',
      leadStage: 'WON',
      requirements: 'Annual 600-pax Executive Summit + Gala Evening with full AV & VIP hospitality.',
      portalToken: 'cp_meridian_demo_2026',
    },
  });

  const [caterer, avVendor, decorVendor] = await Promise.all([
    prisma.vendor.create({
      data: {
        organizationId: org.id,
        name: 'Saffron & Slate Hospitality',
        category: 'CATERING',
        contactName: 'Kabir Malhotra',
        email: 'kabir@saffronslate.in',
        phone: '+91 98200 11223',
        city: 'Mumbai',
        gstNumber: '27AABCS1429B1Z5',
        verified: true,
        rating: 4.9,
      },
    }),
    prisma.vendor.create({
      data: {
        organizationId: org.id,
        name: 'LumenStage AV Systems',
        category: 'AV_TECH',
        contactName: 'Vikram Rao',
        email: 'vikram@lumenstage.io',
        phone: '+91 98111 44556',
        city: 'Bengaluru',
        gstNumber: '29AABCL9081K1Z2',
        verified: true,
        rating: 4.8,
      },
    }),
    prisma.vendor.create({
      data: {
        organizationId: org.id,
        name: 'Atelier Veda Spatials',
        category: 'DECORATION',
        contactName: 'Meera Nair',
        email: 'meera@atelierveda.com',
        phone: '+91 98450 77889',
        city: 'Mumbai',
        verified: true,
        rating: 4.9,
      },
    }),
  ]);

  const now = Date.now();
  const event1 = await prisma.event.create({
    data: {
      organizationId: org.id,
      createdById: owner.id,
      clientId: client.id,
      title: 'EVNZARA Horizon Summit 2026',
      slug: 'evnzara-horizon-2026',
      category: 'CONFERENCE',
      status: 'LIVE',
      description:
        'Flagship 2-day executive leadership, product showcase, and gala evening powered end-to-end on EVNZARA EventOS.',
      venue: 'Jio World Convention Centre',
      city: 'Mumbai',
      country: 'India',
      startDate: new Date(now + 10 * 24 * 3600 * 1000),
      endDate: new Date(now + 11 * 24 * 3600 * 1000),
      capacity: 600,
      targetBudget: 2400000,
      expectedRevenue: 3100000,
      eventManagerName: 'Aarav Mehta',
      currency: 'INR',
      isPublic: true,
    },
  });

  const ch1 = await prisma.eventChapter.create({
    data: {
      eventId: event1.id,
      title: 'Day 1: Executive Check-In & Opening Keynote',
      description: 'VIP badge issuance, breakfast networking, and main stage keynote.',
      location: 'Jasmine Hall A',
      leadName: 'Aarav Mehta',
      startTime: new Date(now + 10 * 24 * 3600 * 1000),
      endTime: new Date(now + 10 * 24 * 3600 * 1000 + 4 * 3600 * 1000),
      capacity: 600,
      sortOrder: 1,
    },
  });

  const ch2 = await prisma.eventChapter.create({
    data: {
      eventId: event1.id,
      title: 'Day 1 Evening: Champagne Networking Gala',
      description: 'Curated dinner reception, live acoustic ensemble & partner awards.',
      location: 'Grand Terrace Pavilion',
      leadName: 'Riya Kapoor',
      startTime: new Date(now + 10 * 24 * 3600 * 1000 + 9 * 3600 * 1000),
      endTime: new Date(now + 10 * 24 * 3600 * 1000 + 13 * 3600 * 1000),
      capacity: 350,
      sortOrder: 2,
    },
  });

  await prisma.task.createMany({
    data: [
      {
        eventId: event1.id,
        chapterId: ch1.id,
        title: 'Lock 18m curved LED wall & backup generator rider',
        status: 'DONE',
        priority: 'CRITICAL',
        category: 'AV_TECH',
        assigneeName: 'Vikram Rao',
      },
      {
        eventId: event1.id,
        chapterId: ch1.id,
        title: 'Calibrate 6 QR check-in tablets at Atrium Desks 1-4',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        category: 'OPERATIONS',
        assigneeName: 'Riya Kapoor',
      },
      {
        eventId: event1.id,
        chapterId: ch2.id,
        title: 'Approve final plated tasting menu & vegan allergen labels',
        status: 'TODO',
        priority: 'HIGH',
        category: 'CATERING',
        assigneeName: 'Aarav Mehta',
      },
    ],
  });

  await prisma.eventVendor.createMany({
    data: [
      {
        eventId: event1.id,
        vendorId: caterer.id,
        roleLabel: 'Executive Catering & Gala Bar',
        quotedAmount: 920000,
        agreedAmount: 860000,
        availabilityStatus: 'CONFIRMED',
        serviceSpecs: '600 pax plated + live artisanal bar',
        internalFeedback: 'Negotiated 6.5% discount on bar package.',
        status: 'BOOKED',
        contractNotes: '50% advance paid; balance 48h post event.',
      },
      {
        eventId: event1.id,
        vendorId: avVendor.id,
        roleLabel: 'Main Stage LED, Audio & Broadcast',
        quotedAmount: 580000,
        agreedAmount: 540000,
        availabilityStatus: 'CONFIRMED',
        serviceSpecs: '18m P2.6 curved LED + dual line array',
        status: 'BOOKED',
      },
      {
        eventId: event1.id,
        vendorId: decorVendor.id,
        roleLabel: 'Architectural Stage & Signage',
        quotedAmount: 420000,
        agreedAmount: 390000,
        availabilityStatus: 'CONFIRMED',
        serviceSpecs: 'Champagne gold monolith wayfinding + stage fascia',
        status: 'QUOTED',
      },
    ],
  });

  const bVenue = await prisma.budgetItem.create({
    data: {
      eventId: event1.id,
      category: 'VENUE',
      title: 'Convention Centre Halls & Lounge',
      estimatedAmount: 750000,
      committedAmount: 720000,
    },
  });
  const bCatering = await prisma.budgetItem.create({
    data: {
      eventId: event1.id,
      category: 'CATERING',
      title: 'Full-Day F&B + Champagne Gala',
      estimatedAmount: 900000,
      committedAmount: 860000,
    },
  });

  await prisma.expense.createMany({
    data: [
      {
        eventId: event1.id,
        budgetItemId: bVenue.id,
        title: 'Jio World Venue Booking Tranche 1',
        category: 'VENUE',
        amount: 720000,
        paymentStatus: 'PAID',
        paidAt: new Date(),
        receiptRef: 'UTR-99401283',
      },
      {
        eventId: event1.id,
        budgetItemId: bCatering.id,
        vendorId: caterer.id,
        title: 'Saffron & Slate 50% Advance',
        category: 'CATERING',
        amount: 430000,
        paymentStatus: 'PAID',
        paidAt: new Date(),
        receiptRef: 'UTR-99401509',
      },
      {
        eventId: event1.id,
        vendorId: avVendor.id,
        title: 'LumenStage Rigging Deposit',
        category: 'AV_TECH',
        amount: 210000,
        paymentStatus: 'PARTIAL',
      },
    ],
  });

  const vipTier = await prisma.ticketTier.create({
    data: {
      eventId: event1.id,
      name: 'Executive VIP Pass',
      description: 'All-chapter access, front-row keynote seating & Champagne Gala',
      price: 4999,
      currency: 'INR',
      quantityTotal: 150,
      quantitySold: 2,
      isActive: true,
    },
  });
  await prisma.ticketTier.create({
    data: {
      eventId: event1.id,
      name: 'Summit Standard Pass',
      description: 'Main keynote + exhibition hall access',
      price: 1499,
      currency: 'INR',
      quantityTotal: 450,
      quantitySold: 0,
      isActive: true,
    },
  });

  const g1 = await prisma.guest.create({
    data: {
      eventId: event1.id,
      name: 'Ananya Sharma',
      email: 'ananya@fintechlabs.in',
      phone: '+91 98209 33110',
      segment: 'VIP',
      rsvpStatus: 'GOING',
      inviteCode: 'INV-VIP101',
      respondedAt: new Date(),
    },
  });
  await prisma.guest.create({
    data: {
      eventId: event1.id,
      name: 'Rohan Kulkarni',
      email: 'rohan@ventures.in',
      phone: '+91 98209 33111',
      segment: 'SPEAKER',
      rsvpStatus: 'GOING',
      inviteCode: 'INV-SPK202',
      respondedAt: new Date(),
    },
  });
  await prisma.guest.create({
    data: {
      eventId: event1.id,
      name: 'Neha Verma',
      email: 'neha@pressmedia.in',
      segment: 'MEDIA',
      rsvpStatus: 'INVITED',
      inviteCode: 'INV-MED303',
    },
  });

  const order1 = await prisma.ticketOrder.create({
    data: {
      eventId: event1.id,
      tierId: vipTier.id,
      buyerName: 'Ananya Sharma',
      buyerEmail: 'ananya@fintechlabs.in',
      quantity: 2,
      totalAmount: 9998,
      currency: 'INR',
      status: 'PAID',
      paymentProvider: 'RAZORPAY',
      razorpayOrderId: 'order_seed_vip01',
      razorpayPaymentId: 'pay_seed_vip01',
    },
  });

  await prisma.eventPass.createMany({
    data: [
      {
        eventId: event1.id,
        orderId: order1.id,
        guestId: g1.id,
        holderName: 'Ananya Sharma',
        holderEmail: 'ananya@fintechlabs.in',
        passCode: 'EVZ-EVNZ-VIP1001',
        tierName: 'Executive VIP Pass',
        status: 'CHECKED_IN',
        checkedInAt: new Date(),
        checkedInBy: 'Riya Kapoor',
        checkedInChapter: 'Main Gate',
      },
      {
        eventId: event1.id,
        orderId: order1.id,
        holderName: 'Siddharth Rao',
        holderEmail: 'ananya@fintechlabs.in',
        passCode: 'EVZ-EVNZ-VIP1002',
        tierName: 'Executive VIP Pass',
        status: 'VALID',
      },
    ],
  });

  await prisma.incidentLog.create({
    data: {
      eventId: event1.id,
      title: 'VIP Gate Scanner Wi-Fi Redundancy Check',
      description: 'Backup 5G hotspot provisioned at Jasmine Hall A check-in desk.',
      severity: 'LOW',
      status: 'RESOLVED',
      reportedBy: 'Riya Kapoor',
      assignedTo: 'LumenStage IT',
      resolvedAt: new Date(),
    },
  });

  await prisma.event.create({
    data: {
      organizationId: org.id,
      createdById: owner.id,
      title: 'Oberoi Udaivilas Destination Wedding',
      slug: 'kapoor-oberoi-udaipur',
      category: 'WEDDING',
      status: 'PLANNING',
      description: '3-day luxury destination celebration across Courtyard, Lakeside & Palace Lawns.',
      venue: 'The Oberoi Udaivilas',
      city: 'Udaipur',
      country: 'India',
      startDate: new Date(now + 45 * 24 * 3600 * 1000),
      endDate: new Date(now + 48 * 24 * 3600 * 1000),
      capacity: 280,
      targetBudget: 6500000,
      expectedRevenue: 7800000,
      eventManagerName: 'Aarav Mehta',
      currency: 'INR',
      isPublic: true,
    },
  });

  console.log('Seeded EVNZARA workspace successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
