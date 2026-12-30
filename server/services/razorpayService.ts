import crypto from 'crypto';
import Razorpay from 'razorpay';
import { ENV, isRazorpayConfigured } from '../config/env.ts';

let client: Razorpay | null = null;

function getClient(): Razorpay | null {
  if (!isRazorpayConfigured()) return null;
  if (!client) {
    client = new Razorpay({
      key_id: ENV.RAZORPAY_KEY_ID,
      key_secret: ENV.RAZORPAY_KEY_SECRET,
    });
  }
  return client;
}

export function getRazorpayPublicStatus() {
  return {
    configured: isRazorpayConfigured(),
    mode: isRazorpayConfigured() ? (ENV.RAZORPAY_KEY_ID.startsWith('rzp_live_') ? 'live' : 'test') : 'unconfigured',
    keyId: isRazorpayConfigured() ? ENV.RAZORPAY_KEY_ID : null,
  };
}

export async function createRazorpayOrder(amountInr: number, receipt: string) {
  const rp = getClient();
  if (!rp) {
    throw new Error('RAZORPAY_NOT_CONFIGURED');
  }
  const amountPaise = Math.round(amountInr * 100);
  const order = await rp.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt,
    notes: {
      brand: 'NATURORA',
    },
  });
  return order;
}

export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
): boolean {
  if (!isRazorpayConfigured()) return false;
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto
    .createHmac('sha256', ENV.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(razorpaySignature, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}
