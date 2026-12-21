import {
  BadGatewayException, ConflictException, ForbiddenException, Injectable, NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { BillingPayment, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  billingEnabled, BOOKINGS_MODULE, nextBillingMonth, PROMO_LIMIT, PROMO_PRICE_RUB,
  REGULAR_PRICE_RUB, renewalAvailable, subscriptionActive,
} from './billing-policy.js';
import { getSafeConfirmationUrl, YooKassaClient, type YooPayment } from './yookassa.client.js';

const FRESH_CREATE_MS = 23 * 60 * 60 * 1000;

@Injectable()
export class BillingService {
  constructor(private readonly db: PrismaService, private readonly provider: YooKassaClient) {}

  async status(userId: string) {
    const salonId = await this.ownerSalon(userId);
    const [subscription, promo, pending, used] = await Promise.all([
      this.db.moduleSubscription.findUnique({ where: this.moduleKey(salonId) }),
      this.db.billingPromo.findUnique({ where: this.moduleKey(salonId) }),
      this.db.billingPayment.findFirst({ where: { salonId, moduleCode: BOOKINGS_MODULE, status: 'PENDING' } }),
      this.db.billingPromo.count({ where: { moduleCode: BOOKINGS_MODULE } }),
    ]);
    const promoRemaining = Math.max(0, PROMO_LIMIT - used);
    const enabled = billingEnabled();
    return {
      enabled,
      checkoutConfigured: this.provider.ready(),
      module: BOOKINGS_MODULE,
      activeUntil: subscription?.activeUntil ?? null,
      canCreateBookings: !enabled || subscriptionActive(subscription?.activeUntil),
      renewalAvailable: renewalAvailable(subscription?.activeUntil, new Date()),
      priceRub: pending?.priceRub ?? (promo || promoRemaining > 0 ? PROMO_PRICE_RUB : REGULAR_PRICE_RUB),
      promoPriceRub: PROMO_PRICE_RUB,
      regularPriceRub: REGULAR_PRICE_RUB,
      promoRemaining,
      pendingPaymentId: pending?.id ?? null,
    };
  }

  async checkout(userId: string) {
    const salonId = await this.ownerSalon(userId);
    if (!billingEnabled() || !this.provider.ready()) {
      throw new ServiceUnavailableException('Тестовая оплата пока недоступна.');
    }
    const payment = await this.reserve(salonId);
    const remote = payment.providerId
      ? await this.provider.read(payment.providerId)
      : await this.provider.create(payment.id, payment.priceRub);
    const result = await this.apply(payment.id, remote);
    return {
      paymentId: payment.id,
      confirmationUrl: result.status === 'PENDING' ? getSafeConfirmationUrl(remote) : null,
    };
  }

  async refresh(userId: string, paymentId: string) {
    const salonId = await this.ownerSalon(userId);
    const payment = await this.db.billingPayment.findFirst({ where: { id: paymentId, salonId, moduleCode: BOOKINGS_MODULE } });
    if (!payment) throw new NotFoundException('Платёж не найден.');
    if (payment.status !== 'PENDING' || !payment.providerId) return { status: payment.status };
    return this.apply(payment.id, await this.provider.read(payment.providerId));
  }

  async handleNotification(providerId: string): Promise<void> {
    if (!this.provider.ready() || !/^[\da-f-]{36}$/i.test(providerId)) return;
    const payment = await this.db.billingPayment.findUnique({ where: { providerId } });
    if (!payment || payment.status !== 'PENDING') return;
    // The notification body never grants access; only an authenticated provider GET can.
    const result = await this.apply(payment.id, await this.provider.read(providerId));
    if (result.status === 'PENDING') {
      throw new ServiceUnavailableException('Платёж ещё не перешёл в окончательный статус.');
    }
  }

  private async ownerSalon(userId: string): Promise<string> {
    const membership = await this.db.salonMembership.findFirst({
      where: { userId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { salonId: true, role: true },
    });
    if (membership?.role !== 'OWNER') throw new ForbiddenException('Оплата доступна только владельцу салона.');
    return membership.salonId;
  }

  private moduleKey(salonId: string) {
    return { salonId_moduleCode: { salonId, moduleCode: BOOKINGS_MODULE } };
  }

  private async lock(tx: Prisma.TransactionClient): Promise<void> {
    // All reservation/settlement writes are serialized together, even across API replicas.
    // The provider request is deliberately outside this short transaction.
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(42612, 1)`;
  }

  private async reserve(salonId: string): Promise<BillingPayment> {
    return this.db.$transaction(async tx => {
      await this.lock(tx);
      const now = new Date();
      const abandoned = await tx.billingPayment.findMany({
        where: {
          moduleCode: BOOKINGS_MODULE, status: 'PENDING', providerId: null,
          createdAt: { lt: new Date(now.getTime() - FRESH_CREATE_MS) },
        },
        select: { id: true, salonId: true },
      });
      if (abandoned.length) {
        // These attempts never returned a checkout link. Do not retry their old provider keys.
        await tx.billingPayment.updateMany({
          where: { id: { in: abandoned.map(p => p.id) } },
          data: { status: 'CANCELED', finalizedAt: now },
        });
        await tx.billingPromo.deleteMany({
          where: { moduleCode: BOOKINGS_MODULE, confirmed: false, salonId: { in: abandoned.map(p => p.salonId) } },
        });
      }
      const pending = await tx.billingPayment.findFirst({ where: { salonId, moduleCode: BOOKINGS_MODULE, status: 'PENDING' } });
      if (pending) return pending;
      const subscription = await tx.moduleSubscription.findUnique({ where: this.moduleKey(salonId) });
      if (!renewalAvailable(subscription?.activeUntil, now)) {
        throw new ConflictException('Продление открывается за 7 дней до окончания подписки.');
      }
      let promo = await tx.billingPromo.findUnique({ where: this.moduleKey(salonId) });
      if (!promo) {
        const used = await tx.billingPromo.findMany({ where: { moduleCode: BOOKINGS_MODULE }, select: { slot: true, confirmed: true } });
        const occupied = new Set(used.map(row => row.slot));
        let slot = 1;
        while (slot <= PROMO_LIMIT && occupied.has(slot)) slot++;
        if (slot <= PROMO_LIMIT) {
          promo = await tx.billingPromo.create({ data: { salonId, moduleCode: BOOKINGS_MODULE, slot } });
        } else if (used.some(row => !row.confirmed)) {
          throw new ConflictException('Все промоместа пока зарезервированы. Попробуйте позже, когда завершатся начатые платежи.');
        }
      }
      return tx.billingPayment.create({
        data: { salonId, moduleCode: BOOKINGS_MODULE, priceRub: promo ? PROMO_PRICE_RUB : REGULAR_PRICE_RUB },
      });
    });
  }

  private async apply(id: string, remote: YooPayment) {
    return this.db.$transaction(async tx => {
      await this.lock(tx);
      const payment = await tx.billingPayment.findUniqueOrThrow({ where: { id } });
      if (payment.status !== 'PENDING') return { status: payment.status };
      if (remote.test !== true || (payment.providerId && payment.providerId !== remote.id) ||
        remote.metadata?.billingPaymentId !== payment.id || remote.amount?.currency !== 'RUB' ||
        remote.amount.value !== payment.priceRub.toFixed(2) ||
        !['pending', 'canceled', 'succeeded'].includes(remote.status) ||
        (remote.status === 'succeeded' && remote.paid !== true)) {
        throw new BadGatewayException('Параметры платежа ЮKassa не совпали с заказом.');
      }

      if (remote.status === 'pending') {
        if (!payment.providerId) await tx.billingPayment.update({ where: { id }, data: { providerId: remote.id } });
        return { status: payment.status };
      }

      const now = new Date();
      const status = remote.status === 'succeeded' ? 'SUCCEEDED' : 'CANCELED';
      await tx.billingPayment.update({ where: { id }, data: { status, providerId: remote.id, finalizedAt: now } });

      const key = this.moduleKey(payment.salonId);
      if (status === 'CANCELED') {
        await tx.billingPromo.deleteMany({ where: { salonId: payment.salonId, moduleCode: BOOKINGS_MODULE, confirmed: false } });
        return { status };
      }
      if (payment.priceRub === PROMO_PRICE_RUB) {
        await tx.billingPromo.update({ where: key, data: { confirmed: true } });
      }
      const current = await tx.moduleSubscription.findUnique({ where: key });
      const base = current && current.activeUntil > now ? current.activeUntil : now;
      const activeUntil = nextBillingMonth(base);
      await tx.moduleSubscription.upsert({
        where: key,
        create: { salonId: payment.salonId, moduleCode: BOOKINGS_MODULE, activeUntil },
        update: { activeUntil },
      });
      return { status };
    });
  }
}
