export interface ApiSuccess<T> {
  data: T;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface HealthStatus {
  status: 'ok';
}

export interface PublicUser {
  id: EntityId;
  phoneNumber: string;
  phoneVerifiedAt: string | null;
  displayName: string | null;
  township: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  accessToken: string;
  user: PublicUser;
}

export interface VerificationStarted {
  phoneNumber: string;
  status: 'pending';
}

export interface UpdateUserProfile {
  displayName?: string;
  township?: string | null;
}

export type CurrencyCode = 'MMK';
export type EntityId = string;

export const listingCategories = [
  'ELECTRONICS',
  'TOOLS',
  'HOME',
  'OUTDOOR',
  'SPORTS',
  'EVENTS',
  'OTHER',
] as const;

export type ListingCategory = (typeof listingCategories)[number];

export const listingCategoryLabels: Record<ListingCategory, string> = {
  ELECTRONICS: 'Electronics',
  TOOLS: 'Tools & DIY',
  HOME: 'Home & Kitchen',
  OUTDOOR: 'Outdoor & Camping',
  SPORTS: 'Sports & Fitness',
  EVENTS: 'Events & Parties',
  OTHER: 'Other',
};

export const listingSortOptions = [
  'newest',
  'price_asc',
  'price_desc',
  'title_asc',
] as const;

export type ListingSort = (typeof listingSortOptions)[number];

export const listingSortLabels: Record<ListingSort, string> = {
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  title_asc: 'Name: A to Z',
};

export const yangonTownships = [
  'Bahan',
  'Hlaing',
  'Kamayut',
  'Sanchaung',
  'Tamwe',
  'Yankin',
] as const;

export const listingStatuses = ['ACTIVE', 'PAUSED'] as const;
export type ListingStatus = (typeof listingStatuses)[number];

export interface CreateListingInput {
  title: string;
  description: string;
  category: ListingCategory;
  township: string;
  pricePerDay: number;
}

export interface UpdateListingInput extends Partial<CreateListingInput> {
  status?: ListingStatus;
}

export interface PublicListing {
  id: EntityId;
  title: string;
  description: string;
  category: ListingCategory;
  township: string;
  pricePerDay: number;
  currency: CurrencyCode;
  ownerDisplayName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OwnerListing extends PublicListing {
  status: ListingStatus;
}

export interface ListingSearchParams {
  query?: string;
  category?: ListingCategory;
  township?: string;
  sort?: ListingSort;
  page?: number;
  pageSize?: number;
}

export interface ListingSearchResult {
  items: PublicListing[];
  page: number;
  pageSize: number;
  total: number;
}

export interface MessageParticipant {
  id: EntityId;
  displayName: string | null;
}

export interface MessageListing {
  id: EntityId;
  title: string;
  category: ListingCategory;
  township: string;
}

export interface ConversationMessage {
  id: EntityId;
  senderId: EntityId;
  body: string;
  createdAt: string;
  readAt: string | null;
}

export interface MessageConversationSummary {
  id: EntityId;
  listing: MessageListing;
  otherParticipant: MessageParticipant;
  lastMessage: ConversationMessage | null;
  unreadCount: number;
  updatedAt: string;
}

export interface MessageConversation extends MessageConversationSummary {
  messages: ConversationMessage[];
}

export interface StartConversationInput {
  listingId: EntityId;
  body: string;
}

export interface StartConversationResult {
  conversationId: EntityId;
}

export interface SendMessageInput {
  body: string;
}
