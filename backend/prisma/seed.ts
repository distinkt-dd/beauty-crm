import 'dotenv/config';
import * as argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  BookingStatus,
  PrismaClient,
  SalonRole,
} from '../src/generated/prisma/client.js';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(base: Date, offset: number): Date {
  const date = new Date(base);
  date.setDate(date.getDate() + offset);
  return date;
}

async function clearDemoData(): Promise<void> {
  await prisma.clientNote.deleteMany();
  await prisma.bookingWindow.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.servicePhoto.deleteMany();
  await prisma.service.deleteMany();
  await prisma.salonModule.deleteMany();
  await prisma.salonInvitation.deleteMany();
  await prisma.salonJoinRequest.deleteMany();
  await prisma.showcasePhoto.deleteMany();
  await prisma.salonMembership.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
  await prisma.salon.deleteMany();
}

async function main(): Promise<void> {
  const count = await prisma.billingPayment.count() +
    await prisma.billingPromo.count() + await prisma.moduleSubscription.count();
  if (count > 0) {
    throw new Error('В базе есть данные оплаты. Демо-сид запустите в отдельной пустой базе.');
  }
  await clearDemoData();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [ownerPassword, masterPassword] = await Promise.all([
    argon2.hash('Owner12345!'),
    argon2.hash('Master12345!'),
  ]);

  const owner = await prisma.user.create({
    data: {
      email: 'owner@beauty-crm.ru',
      phone: '+79990000001',
      password: ownerPassword,
      name: 'Елена Иванова',
      role: SalonRole.OWNER,
    },
  });

  const masterNails = await prisma.user.create({
    data: {
      email: 'nails@beauty-crm.ru',
      phone: '+79990000002',
      password: masterPassword,
      name: 'Ирина Петрова',
      role: SalonRole.MASTER,
    },
  });

  const masterHair = await prisma.user.create({
    data: {
      email: 'hair@beauty-crm.ru',
      phone: '+79990000003',
      password: masterPassword,
      name: 'Ольга Смирнова',
      role: SalonRole.MASTER,
    },
  });

  const salon = await prisma.salon.create({
    data: {
      name: 'Aurora Beauty Studio',
      slug: 'aurora',
      bookingStepMinutes: 30,
      minBookingWindowsPerMonth: 0,
      maxBookingWindowsPerMonth: 30,
    },
  });

  await prisma.salonMembership.create({
    data: {
      salonId: salon.id,
      userId: owner.id,
      role: SalonRole.OWNER,
    },
  });

  const nailsMembership = await prisma.salonMembership.create({
    data: {
      salonId: salon.id,
      userId: masterNails.id,
      role: SalonRole.MASTER,
    },
  });

  const hairMembership = await prisma.salonMembership.create({
    data: {
      salonId: salon.id,
      userId: masterHair.id,
      role: SalonRole.MASTER,
    },
  });

  const bookingModule = await prisma.module.findUnique({
    where: { id: 'booking' },
    select: { id: true },
  });
  if (bookingModule) {
    await prisma.salonModule.create({
      data: {
        salonId: salon.id,
        moduleId: bookingModule.id,
      },
    });
  }

  const [manicure, brows, haircut, coloring, facial] = await Promise.all([
    prisma.service.create({
      data: {
        salonId: salon.id,
        name: 'Маникюр + гель-лак',
        description: 'Аккуратный маникюр и стойкое покрытие гель-лаком.',
        price: 2500,
      },
    }),
    prisma.service.create({
      data: {
        salonId: salon.id,
        name: 'Коррекция и окрашивание бровей',
        description: 'Коррекция формы, окрашивание краской или хной.',
        price: 1500,
      },
    }),
    prisma.service.create({
      data: {
        salonId: salon.id,
        name: 'Стрижка и укладка',
        description: 'Женская стрижка любой сложности и укладка.',
        price: 3500,
      },
    }),
    prisma.service.create({
      data: {
        salonId: salon.id,
        name: 'Окрашивание волос в один тон',
        description: 'Однотонное окрашивание профессиональной краской.',
        price: 6500,
      },
    }),
    prisma.service.create({
      data: {
        salonId: salon.id,
        name: 'Уход за лицом',
        description: 'Очищение, увлажнение и массаж лица.',
        price: 4000,
      },
    }),
  ]);

  const masters = [
    { id: nailsMembership.id, name: masterNails.name ?? masterNails.email },
    { id: hairMembership.id, name: masterHair.name ?? masterHair.email },
  ];

  const windows: Array<{
    salonId: string;
    masterId: string;
    date: string;
    startTime: string;
    endTime: string;
  }> = [];

  for (const master of masters) {
    for (let offset = 1; offset <= 14; offset += 1) {
      const day = addDays(today, offset);
      if (day.getDay() === 0) {
        continue;
      }
      const date = toDateString(day);
      windows.push(
        {
          salonId: salon.id,
          masterId: master.id,
          date,
          startTime: '10:00',
          endTime: '14:00',
        },
        {
          salonId: salon.id,
          masterId: master.id,
          date,
          startTime: '15:00',
          endTime: '19:00',
        },
      );
    }
  }
  await prisma.bookingWindow.createMany({ data: windows });

  const clientAnna = {
    clientName: 'Анна Соколова',
    clientPhone: '+79991234567',
    clientEmail: 'anna@example.com',
  };
  const clientMaria = {
    clientName: 'Мария Орлова',
    clientPhone: '+79995550101',
    clientEmail: 'maria@example.com',
  };
  const clientEkaterina = {
    clientName: 'Екатерина Волкова',
    clientPhone: '+79995550202',
    clientEmail: null,
  };

  await prisma.booking.createMany({
    data: [
      {
        salonId: salon.id,
        ...clientAnna,
        serviceId: manicure.id,
        serviceName: manicure.name,
        servicePrice: manicure.price,
        masterId: nailsMembership.id,
        masterName: masterNails.name ?? masterNails.email,
        date: toDateString(addDays(today, 2)),
        startTime: '11:00',
        wishes: 'Предпочитаю нюдовые оттенки.',
        status: BookingStatus.CREATED,
      },
      {
        salonId: salon.id,
        ...clientAnna,
        serviceId: brows.id,
        serviceName: brows.name,
        servicePrice: brows.price,
        masterId: nailsMembership.id,
        masterName: masterNails.name ?? masterNails.email,
        date: toDateString(addDays(today, 4)),
        startTime: '15:30',
        wishes: null,
        status: BookingStatus.CONFIRMED,
      },
      {
        salonId: salon.id,
        ...clientAnna,
        serviceId: manicure.id,
        serviceName: manicure.name,
        servicePrice: manicure.price,
        masterId: nailsMembership.id,
        masterName: masterNails.name ?? masterNails.email,
        date: toDateString(addDays(today, -3)),
        startTime: '10:00',
        wishes: null,
        status: BookingStatus.COMPLETED,
      },
      {
        salonId: salon.id,
        ...clientMaria,
        serviceId: haircut.id,
        serviceName: haircut.name,
        servicePrice: haircut.price,
        masterId: hairMembership.id,
        masterName: masterHair.name ?? masterHair.email,
        date: toDateString(addDays(today, 1)),
        startTime: '12:30',
        wishes: 'Хочу сохранить длину.',
        status: BookingStatus.CONFIRMED,
      },
      {
        salonId: salon.id,
        ...clientMaria,
        serviceId: coloring.id,
        serviceName: coloring.name,
        servicePrice: coloring.price,
        masterId: hairMembership.id,
        masterName: masterHair.name ?? masterHair.email,
        date: toDateString(addDays(today, 5)),
        startTime: '10:30',
        wishes: null,
        status: BookingStatus.CREATED,
      },
      {
        salonId: salon.id,
        ...clientEkaterina,
        serviceId: manicure.id,
        serviceName: manicure.name,
        servicePrice: manicure.price,
        masterId: nailsMembership.id,
        masterName: masterNails.name ?? masterNails.email,
        date: toDateString(addDays(today, 3)),
        startTime: '10:30',
        wishes: null,
        status: BookingStatus.CONFIRMED,
      },
      {
        salonId: salon.id,
        ...clientEkaterina,
        serviceId: facial.id,
        serviceName: facial.name,
        servicePrice: facial.price,
        masterId: hairMembership.id,
        masterName: masterHair.name ?? masterHair.email,
        date: toDateString(addDays(today, 2)),
        startTime: '15:30',
        wishes: null,
        status: BookingStatus.CREATED,
      },
      {
        salonId: salon.id,
        ...clientMaria,
        serviceId: haircut.id,
        serviceName: haircut.name,
        servicePrice: haircut.price,
        masterId: hairMembership.id,
        masterName: masterHair.name ?? masterHair.email,
        date: toDateString(addDays(today, -4)),
        startTime: '12:00',
        wishes: null,
        status: BookingStatus.NO_SHOW,
      },
    ],
  });

  await prisma.clientNote.create({
    data: {
      salonId: salon.id,
      clientPhone: clientAnna.clientPhone,
      notes: 'Предпочитает нюдовые оттенки, чувствительная кутикула.',
    },
  });

  console.log('Seed completed.');
  console.log(`Owner: owner@beauty-crm.ru / Owner12345!`);
  console.log(`Master (nails): nails@beauty-crm.ru / Master12345!`);
  console.log(`Master (hair): hair@beauty-crm.ru / Master12345!`);
  console.log(`Salon: ${salon.name} (slug: ${salon.slug})`);
  console.log(`Demo client phone: ${clientAnna.clientPhone}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
