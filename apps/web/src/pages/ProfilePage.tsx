import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, type ReactElement } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../auth/AuthContext';

const profileSchema = z.object({
  displayName: z.string().trim().min(1, 'Enter a name to show on your profile.').max(80),
  township: z.string().trim().max(100, 'Township must be 100 characters or fewer.'),
});

type ProfileFields = z.infer<typeof profileSchema>;

export default function ProfilePage(): ReactElement {
  const navigate = useNavigate();
  const { user, updateProfile, logout } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const form = useForm<ProfileFields>({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: '', township: '' },
  });

  useEffect(() => {
    form.reset({
      displayName: user?.displayName ?? '',
      township: user?.township ?? '',
    });
  }, [form, user]);

  const saveProfile: SubmitHandler<ProfileFields> = async (values) => {
    setMessage(null);
    setRequestError(null);
    try {
      await updateProfile({
        displayName: values.displayName.trim(),
        township: values.township.trim() || null,
      });
      setMessage('Your profile has been saved.');
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : 'Unable to save your profile.',
      );
    }
  };

  const signOut = async () => {
    setRequestError(null);
    try {
      await logout();
      navigate('/', { replace: true });
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : 'Unable to sign out right now.',
      );
    }
  };

  return (
    <main className="account-page page-width">
      <section className="profile-card" aria-labelledby="profile-title">
        <div className="profile-heading">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              Your account
            </p>
            <h1 id="profile-title">
              {user?.displayName ? `Hello, ${user.displayName}.` : 'Complete your profile.'}
            </h1>
          </div>
          <button className="text-button" type="button" onClick={signOut}>
            Sign out
          </button>
        </div>

        {message && (
          <p className="form-message form-message-success" role="status">
            {message}
          </p>
        )}
        {requestError && (
          <p className="form-message form-message-error" role="alert">
            {requestError}
          </p>
        )}

        <div className="profile-listing-links">
          <Link className="button button-secondary" to="/messages">
            Messages
          </Link>
          <Link className="button button-secondary" to="/my-listings">
            Manage my listings
          </Link>
          <Link className="text-button" to="/listings/new">
            List an item
          </Link>
        </div>

        <form className="account-form profile-form" onSubmit={form.handleSubmit(saveProfile)}>
          <div className="verified-phone">
            <div>
              <span className="profile-label">Verified phone number</span>
              <strong>{user?.phoneNumber}</strong>
            </div>
            <span className="verified-badge">Verified</span>
          </div>

          <label htmlFor="displayName">Name</label>
          <input
            id="displayName"
            autoComplete="name"
            maxLength={80}
            {...form.register('displayName')}
            aria-invalid={Boolean(form.formState.errors.displayName)}
            aria-describedby={
              form.formState.errors.displayName ? 'display-name-error' : undefined
            }
          />
          {form.formState.errors.displayName && (
            <span className="field-error" id="display-name-error">
              {form.formState.errors.displayName.message}
            </span>
          )}

          <label htmlFor="township">Township <span>(optional)</span></label>
          <input
            id="township"
            autoComplete="address-level3"
            maxLength={100}
            {...form.register('township')}
            aria-invalid={Boolean(form.formState.errors.township)}
            aria-describedby={
              form.formState.errors.township ? 'township-error' : undefined
            }
          />
          {form.formState.errors.township && (
            <span className="field-error" id="township-error">
              {form.formState.errors.township.message}
            </span>
          )}

          <button
            className="button button-primary account-submit"
            type="submit"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      </section>
    </main>
  );
}
