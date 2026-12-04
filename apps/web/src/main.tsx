import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './auth/AuthContext';
import RequireAuth from './auth/RequireAuth';
import HomePage from './pages/HomePage';
import InformationPage from './pages/InformationPage';
import './styles.css';

const DiscoveryPage = React.lazy(() => import('./pages/DiscoveryPage'));
const ListingFormPage = React.lazy(() => import('./pages/ListingFormPage'));
const LoginPage = React.lazy(() => import('./pages/LoginPage'));
const MessagesPage = React.lazy(() => import('./pages/MessagesPage'));
const MyListingsPage = React.lazy(() => import('./pages/MyListingsPage'));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage'));

const queryClient = new QueryClient();
const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'discover',
        element: <DiscoveryPage />,
      },
      {
        path: 'about',
        element: (
          <InformationPage
            eyebrow="Who we are"
            title="About SwapCircle"
            intro="SwapCircle is an early-stage peer-to-peer rental marketplace concept designed for Myanmar, with a focused pilot planned for selected Yangon townships."
            sections={[
              {
                title: 'Access over ownership',
                body: 'We believe people should be able to use useful things when they need them, without every item needing a permanent place in every home.',
              },
              {
                title: 'Local by nature',
                body: 'SwapCircle is being shaped around neighborhood sharing: helping people nearby make better use of the things they already own.',
              },
              {
                title: 'Built one step at a time',
                body: 'We are developing the marketplace in phases, starting with a small Yangon pilot and learning from the people it is meant to serve.',
              },
            ]}
          />
        ),
      },
      {
        path: 'vision',
        element: (
          <InformationPage
            eyebrow="Where we're headed"
            title="Our vision"
            intro="A future where getting what you need is easier than owning everything—and sharing brings neighbors closer."
            sections={[
              {
                title: 'More useful things, used more often',
                body: 'We imagine everyday items spending less time unused and more time helping someone do, make, or experience something.',
              },
              {
                title: 'Stronger local connections',
                body: 'A thoughtful exchange can be more than a transaction. It can help people discover the value of trust and generosity close to home.',
              },
            ]}
          />
        ),
      },
      {
        path: 'mission',
        element: (
          <InformationPage
            eyebrow="What guides us"
            title="Our mission"
            intro="Make borrowing and lending useful everyday items more local, approachable, and responsible."
            sections={[
              {
                title: 'Make access feel simple',
                body: 'We want to make it easier to find an item for the time you need it, with clear expectations around the rental period and handover.',
              },
              {
                title: 'Support thoughtful sharing',
                body: 'We aim to help owners share items they are comfortable lending and help borrowers treat each item with care.',
              },
              {
                title: 'Learn with the community',
                body: 'We will start small, listen to local needs, and improve the experience before expanding beyond the initial pilot.',
              },
            ]}
          />
        ),
      },
      {
        path: 'how-it-works',
        element: (
          <InformationPage
            eyebrow="The idea"
            title="How SwapCircle will work"
            intro="The planned experience is simple: find something useful nearby, agree on the details, and return it ready for the next person."
            sections={[
              {
                title: '01 · Find an item',
                body: 'Browse items shared by people in your community and choose what suits your plans.',
              },
              {
                title: '02 · Request your dates',
                body: 'Send a request for the time you need. The owner can review the dates and decide whether to approve it.',
              },
              {
                title: '03 · Share and return',
                body: 'Agree on a handover, take care of the item, and coordinate its return with the owner.',
              },
            ]}
            note="This is the planned flow. Listings and booking requests are not live yet."
          />
        ),
      },
      {
        path: 'contact',
        element: (
          <InformationPage
            eyebrow="Stay in touch"
            title="Contact SwapCircle"
            intro="We’re preparing the first chapter of SwapCircle in Yangon and want to make it easy to reach us as the pilot takes shape."
            sections={[
              {
                title: 'Public contact details are coming',
                body: 'We have not set up a public email address or contact form yet, so we will not publish unverified contact details.',
              },
              {
                title: 'Yangon pilot updates',
                body: 'Pilot locations and participation information will be shared here once they are confirmed.',
              },
            ]}
            note="Official contact details will be added here before the pilot opens."
          />
        ),
      },
      {
        path: 'terms',
        element: (
          <InformationPage
            eyebrow="Please read before using"
            title="Terms and Conditions"
            intro="These draft terms describe the planned SwapCircle experience. Last updated December 4, 2026. The marketplace is still being built, and listings, bookings, and payments are not live."
            sections={[
              {
                title: '1. About SwapCircle',
                body: 'SwapCircle is being developed as a peer-to-peer rental marketplace for local communities in Myanmar. These terms apply to use of this website and, once launched, any marketplace features made available through it.',
              },
              {
                title: '2. Accounts and phone verification',
                body: 'You must provide a phone number you control and complete verification to create an account. Keep your profile information accurate and tell us if you believe someone else has accessed your account.',
              },
              {
                title: '3. Listings and rental requests',
                body: 'When listings launch, owners will be responsible for having the right to lend each item and for providing accurate descriptions, condition, availability, and rental details. A request will not be a confirmed booking unless the owner accepts it through the platform.',
              },
              {
                title: '4. Safe and respectful use',
                body: 'Use SwapCircle lawfully and treat other members with respect. Do not post misleading, stolen, unsafe, or prohibited items, misuse another person’s account, or interfere with the service.',
              },
              {
                title: '5. Handover and care',
                body: 'When rentals become available, borrowers and owners will need to agree on handover and return details, communicate any existing damage, and handle items with reasonable care. The platform does not currently arrange or supervise exchanges.',
              },
              {
                title: '6. Service status and payments',
                body: 'The current website does not accept rental requests or payments and does not provide escrow, insurance, or item-condition guarantees. We will publish additional terms before enabling those features.',
              },
              {
                title: '7. Changes and questions',
                body: 'These draft terms may change as the product is developed. Updated terms will be published here before relevant marketplace features launch. Official contact details will be added to the Contact page when available.',
              },
            ]}
            note="Draft for product planning only; not legal advice. These terms need review by qualified Myanmar counsel before the marketplace launches."
          />
        ),
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'signup',
        element: <LoginPage />,
      },
      {
        path: 'profile',
        element: <RequireAuth />,
        children: [
          {
            index: true,
            element: <ProfilePage />,
          },
        ],
      },
      {
        path: 'messages',
        element: <RequireAuth />,
        children: [
          {
            index: true,
            element: <MessagesPage />,
          },
          {
            path: ':conversationId',
            element: <MessagesPage />,
          },
        ],
      },
      {
        path: 'my-listings',
        element: <RequireAuth />,
        children: [
          {
            index: true,
            element: <MyListingsPage />,
          },
        ],
      },
      {
        path: 'listings/new',
        element: <RequireAuth />,
        children: [
          {
            index: true,
            element: <ListingFormPage />,
          },
        ],
      },
      {
        path: 'listings/:listingId/edit',
        element: <RequireAuth />,
        children: [
          {
            index: true,
            element: <ListingFormPage />,
          },
        ],
      },
      {
        path: '*',
        element: (
          <InformationPage
            eyebrow="Page not found"
            title="This page isn't here"
            intro="The page may have moved, or the address may be mistyped."
            sections={[]}
            note="Head back to the SwapCircle home page to explore the idea."
          />
        ),
      },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <React.Suspense
          fallback={
            <main className="account-page page-width">
              <p role="status">Loading SwapCircle…</p>
            </main>
          }
        >
          <RouterProvider router={router} />
        </React.Suspense>
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
