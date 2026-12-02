import { Linking } from 'react-native';
import { router, type Href } from 'expo-router';
import { useSession } from '@/state/session';
import { ApiError } from './api';
import { errorMessage } from './errors';
import { t, type MessageKey } from '@/i18n';
import { toast } from '@/state/toast';

/** AI features need an account: guests are sent to sign-in, then on to where they were going. */
export function withAccount(next: string, go?: () => void) {
  if (useSession.getState().status === 'signedIn') {
    if (go) go();
    else router.push(next as Href);
    return;
  }
  router.push({ pathname: '/sign-in', params: { next } });
}

export const SUPPORT_EMAIL = 'support@cookreel.app';

/** Opens a support email, with what went wrong already filled in. */
export function contactSupport(context: string) {
  const subject = encodeURIComponent(`CookReel: ${context}`);
  void Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}`).catch(() => undefined);
}

/**
 * Shared handling for API failures. Every failure tells the cook what happened and what to do
 * next: a lost connection offers "Try again" (when the caller can retry), a failed purchase
 * offers "Contact support", and running out of credits opens the plans with the numbers.
 */
export function handleApiError(
  error: unknown,
  fallback: MessageKey = 'common.errors.generic',
  options: { retry?: () => void; support?: string } = {},
): void {
  if (error instanceof ApiError) {
    if (error.code === 'insufficient_credits') {
      const required = typeof error.details?.required === 'number' ? String(error.details.required) : undefined;
      router.push({ pathname: '/pricing', params: { reason: 'credits', ...(required ? { required } : {}) } });
      return;
    }
    if (error.code === 'unauthorized') {
      router.push('/sign-in');
      return;
    }
    if (error.code === 'cancelled') return;
  }
  const transient = error instanceof ApiError && ['network', 'timeout', 'rate_limited', 'ai_failed', 'ai_unavailable'].includes(error.code);
  const action =
    options.retry && transient
      ? { label: t('common.actions.retry'), onPress: options.retry }
      : options.support
        ? { label: t('common.actions.contactSupport'), onPress: () => contactSupport(options.support!) }
        : undefined;
  toast(errorMessage(error, fallback), { tone: 'error', durationMs: action ? 6000 : 4500, action });
}
