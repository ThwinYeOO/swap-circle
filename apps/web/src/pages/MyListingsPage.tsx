import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  listingCategoryLabels,
  type ListingStatus,
  type OwnerListing,
} from '@swapcircle/shared';
import { useAuth } from '../auth/AuthContext';
import { apiRequest } from '../services/api';

function formatPrice(price: number): string {
  return `MMK ${new Intl.NumberFormat('en-US').format(price)}`;
}

export default function MyListingsPage(): ReactElement {
  const { accessToken } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();
  const notice =
    typeof location.state === 'object' &&
    location.state !== null &&
    'notice' in location.state &&
    typeof location.state.notice === 'string'
      ? location.state.notice
      : null;
  const listingsQuery = useQuery({
    queryKey: ['my-listings'],
    queryFn: () => {
      if (!accessToken) {
        throw new Error('Sign in to view your listings.');
      }
      return apiRequest<OwnerListing[]>('listings/mine', { accessToken });
    },
    enabled: Boolean(accessToken),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: ListingStatus;
    }) => {
      if (!accessToken) {
        throw new Error('Sign in to manage your listings.');
      }
      return apiRequest<OwnerListing>(`listings/${id}`, {
        method: 'PATCH',
        accessToken,
        body: JSON.stringify({ status }),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      await queryClient.invalidateQueries({ queryKey: ['listings'] });
    },
  });

  return (
    <main className="my-listings-page page-width">
      <div className="my-listings-heading">
        <div>
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Your things, shared
          </p>
          <h1>My listings</h1>
          <p className="account-description">
            Keep your item details and availability up to date.
          </p>
        </div>
        <Link className="button button-primary" to="/listings/new">
          <span aria-hidden="true">＋</span> List an item
        </Link>
      </div>

      {notice && (
        <p className="form-message form-message-success" role="status">
          {notice}
        </p>
      )}

      {statusMutation.isError && (
        <p className="form-message form-message-error" role="alert">
          {statusMutation.error.message}
        </p>
      )}

      {listingsQuery.isPending ? (
        <div className="listing-state" role="status">Loading your listings…</div>
      ) : listingsQuery.isError ? (
        <div className="listing-state listing-state-error" role="alert">
          <h2>We couldn’t load your listings.</h2>
          <p>{listingsQuery.error.message}</p>
          <button
            className="text-button"
            type="button"
            onClick={() => void listingsQuery.refetch()}
          >
            Try again
          </button>
        </div>
      ) : listingsQuery.data.length === 0 ? (
        <section className="listing-empty my-listings-empty">
          <span className="empty-circle" aria-hidden="true">✳</span>
          <h2>Your first listing starts the circle.</h2>
          <p>Add an item you’re comfortable sharing with your neighborhood.</p>
          <Link className="button button-primary empty-listing-cta" to="/listings/new">
            Create a listing <span aria-hidden="true">→</span>
          </Link>
        </section>
      ) : (
        <div className="owner-listing-list">
          {listingsQuery.data.map((listing) => {
            const isUpdating = statusMutation.isPending &&
              statusMutation.variables?.id === listing.id;
            const nextStatus: ListingStatus =
              listing.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';

            return (
              <article className="owner-listing-card" key={listing.id}>
                <div className="owner-listing-details">
                  <div className="owner-listing-meta">
                    <span className={`listing-status listing-status-${listing.status.toLowerCase()}`}>
                      {listing.status === 'ACTIVE' ? 'Active' : 'Paused'}
                    </span>
                    <span>{listingCategoryLabels[listing.category]}</span>
                    <span>{listing.township}, Yangon</span>
                  </div>
                  <h2>{listing.title}</h2>
                  <p>{listing.description}</p>
                  <strong className="owner-listing-price">
                    {formatPrice(listing.pricePerDay)} <span>/ day</span>
                  </strong>
                </div>
                <div className="owner-listing-actions">
                  <Link className="text-button" to={`/listings/${listing.id}/edit`}>
                    Edit
                  </Link>
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={isUpdating}
                    onClick={() =>
                      statusMutation.mutate({ id: listing.id, status: nextStatus })
                    }
                  >
                    {isUpdating
                      ? 'Saving…'
                      : listing.status === 'ACTIVE'
                        ? 'Pause listing'
                        : 'Make active'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
