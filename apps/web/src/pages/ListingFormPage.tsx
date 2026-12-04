import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactElement } from 'react';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import {
  listingCategories,
  listingCategoryLabels,
  yangonTownships,
  type CreateListingInput,
  type OwnerListing,
} from '@swapcircle/shared';
import { useAuth } from '../auth/AuthContext';
import { apiRequest } from '../services/api';

const listingSchema = z.object({
  title: z.string().trim().min(3, 'Add a short, clear item name.').max(120),
  description: z
    .string()
    .trim()
    .min(10, 'Add a few details so borrowers know what to expect.')
    .max(2000),
  category: z.enum(listingCategories),
  township: z.string().trim().min(2, 'Choose a township.').max(100),
  pricePerDay: z
    .number({ error: 'Enter a whole MMK amount.' })
    .int('Enter a whole MMK amount.')
    .min(1, 'Enter a daily price greater than zero.')
    .max(2_000_000_000, 'Enter a lower daily price.'),
});

type ListingFields = z.infer<typeof listingSchema>;

const emptyListing: ListingFields = {
  title: '',
  description: '',
  category: 'OTHER',
  township: '',
  pricePerDay: 0,
};

export default function ListingFormPage(): ReactElement {
  const { listingId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { accessToken } = useAuth();
  const [requestError, setRequestError] = useState<string | null>(null);
  const isEditing = Boolean(listingId);

  const myListingsQuery = useQuery({
    queryKey: ['my-listings'],
    queryFn: () => {
      if (!accessToken) {
        throw new Error('Sign in to edit a listing.');
      }
      return apiRequest<OwnerListing[]>('listings/mine', { accessToken });
    },
    enabled: Boolean(accessToken && isEditing),
  });
  const currentListing = myListingsQuery.data?.find((listing) => listing.id === listingId);
  const form = useForm<ListingFields>({
    resolver: zodResolver(listingSchema),
    defaultValues: emptyListing,
  });

  useEffect(() => {
    if (currentListing) {
      form.reset({
        title: currentListing.title,
        description: currentListing.description,
        category: currentListing.category,
        township: currentListing.township,
        pricePerDay: currentListing.pricePerDay,
      });
    }
  }, [currentListing, form]);

  const saveListing: SubmitHandler<ListingFields> = async (values) => {
    if (!accessToken) {
      setRequestError('Sign in before creating or editing a listing.');
      return;
    }

    setRequestError(null);
    try {
      const input: CreateListingInput = values;
      await apiRequest<OwnerListing>(
        isEditing ? `listings/${listingId}` : 'listings',
        {
          method: isEditing ? 'PATCH' : 'POST',
          accessToken,
          body: JSON.stringify(input),
        },
      );
      await queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      await queryClient.invalidateQueries({ queryKey: ['listings'] });
      navigate('/my-listings', {
        replace: true,
        state: { notice: isEditing ? 'Your listing has been updated.' : 'Your item is now listed.' },
      });
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : 'Unable to save this listing.',
      );
    }
  };

  if (isEditing && myListingsQuery.isPending) {
    return (
      <main className="account-page page-width">
        <p role="status">Loading your listing…</p>
      </main>
    );
  }

  if (isEditing && myListingsQuery.isError) {
    return (
      <main className="account-page page-width">
        <section className="profile-card" role="alert">
          <h1>We couldn’t load your listing.</h1>
          <p className="account-description">{myListingsQuery.error.message}</p>
          <Link className="button button-primary empty-listing-cta" to="/my-listings">
            Back to my listings
          </Link>
        </section>
      </main>
    );
  }

  if (isEditing && !currentListing) {
    return (
      <main className="account-page page-width">
        <section className="profile-card">
          <h1>Listing not found.</h1>
          <p className="account-description">
            This item may have been removed from your account.
          </p>
          <Link className="button button-primary empty-listing-cta" to="/my-listings">
            Back to my listings
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="account-page page-width">
      <section className="profile-card listing-form-card" aria-labelledby="listing-form-title">
        <p className="eyebrow">
          <span className="eyebrow-dot" />
          {isEditing ? 'Update your item' : 'Share with your community'}
        </p>
        <h1 id="listing-form-title">
          {isEditing ? 'Edit your listing.' : 'List something useful.'}
        </h1>
        <p className="account-description">
          Add clear details and a fair daily price. You can pause your listing any time.
        </p>

        {requestError && (
          <p className="form-message form-message-error" role="alert">
            {requestError}
          </p>
        )}

        <form className="account-form" onSubmit={form.handleSubmit(saveListing)}>
          <label htmlFor="listing-title">Item name</label>
          <input
            id="listing-title"
            autoComplete="off"
            maxLength={120}
            placeholder="e.g. Cordless drill set"
            {...form.register('title')}
            aria-invalid={Boolean(form.formState.errors.title)}
            aria-describedby={form.formState.errors.title ? 'listing-title-error' : undefined}
          />
          {form.formState.errors.title && (
            <span className="field-error" id="listing-title-error">
              {form.formState.errors.title.message}
            </span>
          )}

          <label htmlFor="listing-description">Description</label>
          <textarea
            id="listing-description"
            rows={4}
            maxLength={2000}
            placeholder="Describe the condition, what is included, and anything a borrower should know."
            {...form.register('description')}
            aria-invalid={Boolean(form.formState.errors.description)}
            aria-describedby={
              form.formState.errors.description ? 'listing-description-error' : undefined
            }
          />
          {form.formState.errors.description && (
            <span className="field-error" id="listing-description-error">
              {form.formState.errors.description.message}
            </span>
          )}

          <label htmlFor="listing-category">Category</label>
          <select
            id="listing-category"
            {...form.register('category')}
            aria-invalid={Boolean(form.formState.errors.category)}
            aria-describedby={
              form.formState.errors.category ? 'listing-category-error' : undefined
            }
          >
            {listingCategories.map((category) => (
              <option value={category} key={category}>
                {listingCategoryLabels[category]}
              </option>
            ))}
          </select>

          <label htmlFor="listing-township">Yangon township</label>
          <select
            id="listing-township"
            {...form.register('township')}
            aria-invalid={Boolean(form.formState.errors.township)}
            aria-describedby={
              form.formState.errors.township ? 'listing-township-error' : undefined
            }
          >
            <option value="">Choose a township</option>
            {yangonTownships.map((township) => (
              <option value={township} key={township}>
                {township}
              </option>
            ))}
          </select>
          {form.formState.errors.township && (
            <span className="field-error" id="listing-township-error">
              {form.formState.errors.township.message}
            </span>
          )}

          <label htmlFor="listing-price">Rental price per day <span>(MMK)</span></label>
          <input
            id="listing-price"
            type="number"
            min="1"
            max="2000000000"
            step="1"
            inputMode="numeric"
            placeholder="e.g. 15000"
            {...form.register('pricePerDay', { valueAsNumber: true })}
            aria-invalid={Boolean(form.formState.errors.pricePerDay)}
            aria-describedby={
              form.formState.errors.pricePerDay ? 'listing-price-error' : 'listing-price-hint'
            }
          />
          {form.formState.errors.pricePerDay ? (
            <span className="field-error" id="listing-price-error">
              {form.formState.errors.pricePerDay.message}
            </span>
          ) : (
            <span className="field-hint" id="listing-price-hint">
              Enter a whole-number daily price in MMK.
            </span>
          )}

          <p className="form-footnote listing-photo-note">
            Photo uploads aren’t available yet. We’ll add them before the marketplace expands.
          </p>

          <button
            className="button button-primary account-submit"
            type="submit"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting
              ? 'Saving…'
              : isEditing
                ? 'Save changes'
                : 'Publish listing'}
          </button>
          <Link className="listing-cancel-link" to="/my-listings">
            Cancel
          </Link>
        </form>
      </section>
    </main>
  );
}
