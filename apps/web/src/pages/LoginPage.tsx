import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, type ReactElement } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../auth/AuthContext';
import { ApiRequestError } from '../services/api';

const phoneSchema = z.object({
  phoneNumber: z
    .string()
    .trim()
    .min(7, 'Enter your Myanmar phone number.')
    .max(32, 'Enter a valid phone number.'),
});

const codeSchema = z.object({
  code: z.string().trim().regex(/^\d{4,10}$/, 'Enter the code from your SMS.'),
});

type PhoneFields = z.infer<typeof phoneSchema>;
type CodeFields = z.infer<typeof codeSchema>;

function getRequestError(error: unknown, fallback: string): string {
  if (error instanceof ApiRequestError && error.status === 503) {
    return 'Phone verification is not set up yet, so we cannot send a code. Configure Twilio Verify, then try again.';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export default function LoginPage(): ReactElement {
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname } = location;
  const returnTo =
    typeof location.state === 'object' &&
    location.state !== null &&
    'returnTo' in location.state &&
    typeof location.state.returnTo === 'string' &&
    location.state.returnTo.startsWith('/') &&
    !location.state.returnTo.startsWith('//')
      ? location.state.returnTo
      : '/profile';
  const isSignUp = pathname === '/signup';
  const { user, initializationError, startVerification, verifyCode } = useAuth();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const phoneForm = useForm<PhoneFields>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phoneNumber: '' },
  });
  const codeForm = useForm<CodeFields>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: '' },
  });

  useEffect(() => {
    if (user) {
      navigate(returnTo, { replace: true });
    }
  }, [navigate, returnTo, user]);

  const requestCode: SubmitHandler<PhoneFields> = async (values) => {
    setRequestError(null);
    try {
      const result = await startVerification(values.phoneNumber);
      setPhoneNumber(result.phoneNumber);
      setStep('code');
    } catch (error) {
      setRequestError(getRequestError(error, 'Unable to send a verification code.'));
    }
  };

  const confirmCode: SubmitHandler<CodeFields> = async ({ code }) => {
    setRequestError(null);
    try {
      await verifyCode(phoneNumber, code);
      navigate(returnTo, { replace: true });
    } catch (error) {
      setRequestError(getRequestError(error, 'Unable to verify that code.'));
    }
  };

  const resendCode = async () => {
    setRequestError(null);
    setIsResending(true);
    try {
      await startVerification(phoneNumber);
      codeForm.reset();
    } catch (error) {
      setRequestError(getRequestError(error, 'Unable to resend the code.'));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <main className="auth-page page-width">
      <section className="auth-story" aria-label="About SwapCircle">
        <p className="eyebrow">
          <span className="eyebrow-dot" />
          A little more local
        </p>
        <h1>
          Make room for <em>more.</em>
        </h1>
        <p className="auth-story-copy">
          Find the things you need nearby, share what you own, and make better use
          of the things already in your community.
        </p>
        <div className="auth-story-art" aria-hidden="true">
          <div className="auth-art-sun" />
          <div className="auth-art-orbit" />
          <div className="auth-art-note">Good things<br />travel in circles</div>
          <div className="auth-item-card auth-item-card-camera">
            <span className="auth-item-icon">◎</span>
            <span>
              <strong>Weekend camera</strong>
              <small>Shared nearby</small>
            </span>
            <span className="auth-item-arrow">↗</span>
          </div>
          <div className="auth-item-card auth-item-card-tools">
            <span className="auth-item-icon">✳</span>
            <span>
              <strong>Useful tools</strong>
              <small>Ready when you are</small>
            </span>
            <span className="auth-item-arrow">↗</span>
          </div>
        </div>
        <div className="auth-story-footer">
          <span className="auth-story-check">✓</span>
          Starting with our neighbors in Yangon
        </div>
      </section>

      <section className="account-card" aria-labelledby="account-title">
        {step === 'phone' ? (
          <div className="account-mode-switch" aria-label="Choose account action">
            <Link
              to="/login"
              className={!isSignUp ? 'account-mode-active' : ''}
              aria-current={!isSignUp ? 'page' : undefined}
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              className={isSignUp ? 'account-mode-active' : ''}
              aria-current={isSignUp ? 'page' : undefined}
            >
              Create account
            </Link>
          </div>
        ) : (
          <p className="account-step">STEP 2 OF 2 <span>•</span> PHONE VERIFICATION</p>
        )}

        <p className="eyebrow">
          <span className="eyebrow-dot" />
          {step === 'code' ? 'One quick check' : isSignUp ? 'Join SwapCircle' : 'Welcome back'}
        </p>
        <h2 id="account-title">
          {step === 'code'
            ? 'Check your messages.'
            : isSignUp
              ? 'Create your account.'
              : 'Welcome to the circle.'}
        </h2>
        <p className="account-description">
          {step === 'code'
            ? `Enter the verification code sent to ${phoneNumber}.`
            : isSignUp
              ? 'Start with your Myanmar phone number. We’ll create your account after you verify it.'
              : 'Sign in securely with your Myanmar phone number. No password to remember.'}
        </p>

        {initializationError && (
          <p className="form-message form-message-error" role="alert">
            {initializationError}
          </p>
        )}
        {requestError && (
          <p className="form-message form-message-error" role="alert">
            {requestError}
          </p>
        )}

        {step === 'phone' ? (
          <>
            <form className="account-form" onSubmit={phoneForm.handleSubmit(requestCode)}>
              <label htmlFor="phoneNumber">Myanmar phone number</label>
              <input
                id="phoneNumber"
                type="tel"
                autoComplete="tel"
                placeholder="09 250 123 456"
                {...phoneForm.register('phoneNumber')}
                aria-invalid={Boolean(phoneForm.formState.errors.phoneNumber)}
                aria-describedby={
                  phoneForm.formState.errors.phoneNumber ? 'phone-error' : 'phone-hint'
                }
              />
              {phoneForm.formState.errors.phoneNumber ? (
                <span className="field-error" id="phone-error">
                  {phoneForm.formState.errors.phoneNumber.message}
                </span>
              ) : (
                <span className="field-hint" id="phone-hint">
                  Use a number that can receive text messages.
                </span>
              )}
              <button
                className="button button-primary account-submit"
                type="submit"
                disabled={phoneForm.formState.isSubmitting}
              >
                {phoneForm.formState.isSubmitting
                  ? 'Sending your code…'
                  : isSignUp
                    ? 'Create account'
                    : 'Continue with phone'}
                <span aria-hidden="true">→</span>
              </button>
              <p className="form-footnote">
                By continuing, you agree to our <Link to="/terms">Terms and Conditions</Link>{' '}
                and phone verification. Message and data rates may apply.
              </p>
            </form>
            <p className="account-switch-prompt">
              {isSignUp ? 'Already have an account?' : 'New to SwapCircle?'}{' '}
              <Link to={isSignUp ? '/login' : '/signup'}>
                {isSignUp ? 'Sign in' : 'Create an account'}
              </Link>
            </p>
          </>
        ) : (
          <form className="account-form" onSubmit={codeForm.handleSubmit(confirmCode)}>
            <label htmlFor="code">Verification code</label>
            <input
              id="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={10}
              placeholder="Enter your code"
              {...codeForm.register('code')}
              aria-invalid={Boolean(codeForm.formState.errors.code)}
              aria-describedby={codeForm.formState.errors.code ? 'code-error' : undefined}
            />
            {codeForm.formState.errors.code && (
              <span className="field-error" id="code-error">
                {codeForm.formState.errors.code.message}
              </span>
            )}
            <button
              className="button button-primary account-submit"
              type="submit"
              disabled={codeForm.formState.isSubmitting}
            >
              {codeForm.formState.isSubmitting ? 'Verifying…' : 'Verify and continue'}
              <span aria-hidden="true">→</span>
            </button>
            <div className="code-actions">
              <button
                className="text-button"
                type="button"
                onClick={resendCode}
                disabled={isResending}
              >
                {isResending ? 'Sending…' : 'Resend code'}
              </button>
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setStep('phone');
                  setRequestError(null);
                  codeForm.reset();
                }}
              >
                Change number
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
