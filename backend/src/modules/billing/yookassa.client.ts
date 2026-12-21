import { BadGatewayException, Injectable, ServiceUnavailableException } from '@nestjs/common';

export interface YooPayment {
  id: string;
  status: string;
  paid: boolean;
  test: boolean;
  amount?: { value: string; currency: string };
  recipient?: { account_id: string };
  metadata?: { billingPaymentId?: string };
  confirmation?: { confirmation_url?: string };
}

interface YooConfig {
  shopId: string;
  key: string;
  returnUrl: string;
}

@Injectable()
export class YooKassaClient {
  ready(): boolean {
    return this.config() !== null;
  }

  private config(): YooConfig | null {
    const shopId = process.env.YOOKASSA_TEST_SHOP_ID?.trim();
    const key = process.env.YOOKASSA_TEST_SECRET_KEY?.trim();
    const origin = process.env.BILLING_PUBLIC_APP_URL?.trim();
    if (!shopId || !/^\d+$/.test(shopId) || !key?.startsWith('test_') || !origin) return null;
    try {
      const url = new URL(origin);
      const local = ['localhost', '127.0.0.1'].includes(url.hostname);
      if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
        url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
      url.pathname = '/dashboard/modules';
      return { shopId, key, returnUrl: url.href };
    } catch {
      return null;
    }
  }

  async create(id: string, priceRub: number): Promise<YooPayment> {
    const config = this.requireConfig();
    return this.request('/payments', config, {
      method: 'POST',
      headers: { 'Idempotence-Key': id },
      body: JSON.stringify({
        amount: { value: priceRub.toFixed(2), currency: 'RUB' },
        capture: true,
        payment_method_data: { type: 'bank_card' },
        confirmation: { type: 'redirect', return_url: config.returnUrl },
        description: 'Beauty CRM: модуль записи клиентов, 1 месяц (тест)',
        metadata: { billingPaymentId: id },
      }),
    });
  }

  async read(id: string): Promise<YooPayment> {
    if (!/^[\da-f-]{36}$/i.test(id)) throw new BadGatewayException('Некорректный идентификатор платежа ЮKassa.');
    return this.request('/payments/' + id, this.requireConfig());
  }

  private requireConfig(): YooConfig {
    const config = this.config();
    if (!config) throw new ServiceUnavailableException('Тестовый магазин ЮKassa ещё не настроен.');
    return config;
  }

  private async request(path: string, config: YooConfig, init: RequestInit = {}): Promise<YooPayment> {
    let payment: YooPayment;
    try {
      const headers = new Headers(init.headers);
      headers.set('Authorization', 'Basic ' + Buffer.from(config.shopId + ':' + config.key).toString('base64'));
      headers.set('Content-Type', 'application/json');
      const response = await fetch('https://api.yookassa.ru/v3' + path, {
        ...init,
        headers,
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('Provider request failed');
      payment = await response.json() as YooPayment;
    } catch {
      throw new BadGatewayException('Не удалось получить ответ от ЮKassa. Попробуйте чуть позже.');
    }
    if (!payment || payment.test !== true || payment.recipient?.account_id !== config.shopId ||
      typeof payment.id !== 'string' || !/^[\da-f-]{36}$/i.test(payment.id)) {
      throw new BadGatewayException('ЮKassa не подтвердила тестовый платёж указанного магазина.');
    }
    return payment;
  }
}

export function getSafeConfirmationUrl(payment: YooPayment): string | null {
  const url = payment.confirmation?.confirmation_url;
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password && !parsed.port &&
      ['yoomoney.ru', 'yookassa.ru', 'checkout.yookassa.ru'].includes(parsed.hostname)) return parsed.href;
  } catch {
    // Refuse malformed confirmation URLs.
  }
  throw new BadGatewayException('ЮKassa вернула неожиданный адрес страницы оплаты.');
}
