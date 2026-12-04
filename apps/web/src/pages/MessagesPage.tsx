import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent, type ReactElement } from 'react';
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import type {
  ConversationMessage,
  MessageConversation,
  MessageConversationSummary,
  StartConversationResult,
} from '@swapcircle/shared';
import { useAuth } from '../auth/AuthContext';
import { apiRequest } from '../services/api';

function formatMessageDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function MessageComposer({
  body,
  isSending,
  onBodyChange,
  onSubmit,
}: {
  body: string;
  isSending: boolean;
  onBodyChange(value: string): void;
  onSubmit(event: FormEvent<HTMLFormElement>): void;
}): ReactElement {
  return (
    <form className="message-composer" onSubmit={onSubmit}>
      <label htmlFor="message-body">Your message</label>
      <textarea
        id="message-body"
        value={body}
        onChange={(event) => onBodyChange(event.target.value)}
        maxLength={2000}
        rows={3}
        required
        placeholder="Write a clear, respectful message…"
      />
      <div className="message-composer-footer">
        <span>{body.length}/2000</span>
        <button
          className="button button-primary"
          type="submit"
          disabled={isSending || !body.trim()}
        >
          {isSending ? 'Sending…' : 'Send message'}
        </button>
      </div>
    </form>
  );
}

export default function MessagesPage(): ReactElement {
  const { accessToken, user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { conversationId } = useParams();
  const [searchParams] = useSearchParams();
  const listingId = searchParams.get('listingId')?.trim() ?? '';
  const listingTitle = searchParams.get('listingTitle')?.slice(0, 120);
  const [body, setBody] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const inboxQuery = useQuery({
    queryKey: ['message-conversations'],
    queryFn: () => {
      if (!accessToken) throw new Error('Sign in to view your messages.');
      return apiRequest<MessageConversationSummary[]>('messages/conversations', {
        accessToken,
      });
    },
    enabled: Boolean(accessToken && !conversationId && !listingId),
    refetchInterval: 10_000,
  });

  const conversationQuery = useQuery({
    queryKey: ['message-conversation', conversationId],
    queryFn: () => {
      if (!accessToken || !conversationId) {
        throw new Error('Sign in to view this conversation.');
      }
      return apiRequest<MessageConversation>(
        `messages/conversations/${conversationId}`,
        { accessToken },
      );
    },
    enabled: Boolean(accessToken && conversationId),
    refetchInterval: 10_000,
  });

  const sendMutation = useMutation({
    mutationFn: async (messageBody: string) => {
      if (!accessToken) throw new Error('Sign in to send a message.');
      if (listingId) {
        return apiRequest<StartConversationResult>('messages/conversations', {
          method: 'POST',
          accessToken,
          body: JSON.stringify({ listingId, body: messageBody }),
        });
      }
      if (!conversationId) throw new Error('Choose a listing or conversation first.');
      await apiRequest<ConversationMessage>(
        `messages/conversations/${conversationId}/messages`,
        {
          method: 'POST',
          accessToken,
          body: JSON.stringify({ body: messageBody }),
        },
      );
      return { conversationId };
    },
    onSuccess: async (result) => {
      setBody('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['message-conversations'] }),
        queryClient.invalidateQueries({
          queryKey: ['message-conversation', result.conversationId],
        }),
      ]);
      if (listingId) {
        navigate(`/messages/${result.conversationId}`, { replace: true });
      }
    },
  });

  const lastMessageId = conversationQuery.data?.messages.at(-1)?.id;
  useEffect(() => {
    setBody('');
  }, [conversationId, listingId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [lastMessageId]);

  const submitMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!body.trim() || sendMutation.isPending) return;
    sendMutation.mutate(body.trim());
  };

  if (listingId && !conversationId) {
    return (
      <main className="messages-page page-width">
        <Link className="message-back-link" to="/discover">← Back to listings</Link>
        <section className="message-panel message-start-panel">
          <p className="eyebrow"><span className="eyebrow-dot" />Contact the owner</p>
          <h1>Start a conversation.</h1>
          <p className="account-description">
            {listingTitle
              ? `Ask a question about “${listingTitle}”. Keep your conversation on SwapCircle and agree on the details before making plans.`
              : 'Ask a question about this listing. Keep your conversation on SwapCircle and agree on the details before making plans.'}
          </p>
          {sendMutation.isError && (
            <p className="form-message form-message-error" role="alert">
              {sendMutation.error.message}
            </p>
          )}
          <MessageComposer
            body={body}
            isSending={sendMutation.isPending}
            onBodyChange={setBody}
            onSubmit={submitMessage}
          />
        </section>
      </main>
    );
  }

  if (conversationId) {
    const conversation = conversationQuery.data;
    return (
      <main className="messages-page page-width">
        <Link className="message-back-link" to="/messages">← All messages</Link>
        {conversationQuery.isPending ? (
          <div className="listing-state" role="status">Loading conversation…</div>
        ) : conversationQuery.isError ? (
          <div className="listing-state listing-state-error" role="alert">
            <h1>We couldn’t open this conversation.</h1>
            <p>{conversationQuery.error.message}</p>
            <button
              className="text-button"
              type="button"
              onClick={() => void conversationQuery.refetch()}
            >
              Try again
            </button>
          </div>
        ) : conversation ? (
          <section className="message-panel" aria-labelledby="conversation-title">
            <header className="conversation-heading">
              <div>
                <p className="eyebrow">
                  <span className="eyebrow-dot" />
                  {conversation.listing.township} · Yangon
                </p>
                <h1 id="conversation-title">{conversation.otherParticipant.displayName || 'SwapCircle member'}</h1>
                <p>{conversation.listing.title}</p>
              </div>
              <Link className="button button-secondary" to="/discover">
                Browse items
              </Link>
            </header>

            <div className="message-history" aria-live="polite">
              {conversation.messages.length === 0 ? (
                <p className="message-history-empty">Send a message to start the conversation.</p>
              ) : (
                conversation.messages.map((message: ConversationMessage) => {
                  const isOwnMessage = message.senderId === user?.id;
                  return (
                    <article
                      className={`message-bubble${isOwnMessage ? ' message-bubble-own' : ''}`}
                      key={message.id}
                    >
                      <p>{message.body}</p>
                      <time dateTime={message.createdAt}>
                        {formatMessageDate(message.createdAt)}
                      </time>
                    </article>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {sendMutation.isError && (
              <p className="form-message form-message-error" role="alert">
                {sendMutation.error.message}
              </p>
            )}
            <MessageComposer
              body={body}
              isSending={sendMutation.isPending}
              onBodyChange={setBody}
              onSubmit={submitMessage}
            />
          </section>
        ) : null}
      </main>
    );
  }

  return (
    <main className="messages-page page-width">
      <header className="messages-heading">
        <div>
          <p className="eyebrow"><span className="eyebrow-dot" />Your conversations</p>
          <h1>Messages</h1>
          <p className="account-description">
            Contact owners about their listings and keep your conversations together.
          </p>
        </div>
        <Link className="button button-secondary" to="/discover">Browse listings</Link>
      </header>

      {inboxQuery.isPending ? (
        <div className="listing-state" role="status">Loading your messages…</div>
      ) : inboxQuery.isError ? (
        <div className="listing-state listing-state-error" role="alert">
          <h2>We couldn’t load your messages.</h2>
          <p>{inboxQuery.error.message}</p>
          <button
            className="text-button"
            type="button"
            onClick={() => void inboxQuery.refetch()}
          >
            Try again
          </button>
        </div>
      ) : inboxQuery.data?.length ? (
        <section className="message-inbox" aria-label="Conversations">
          {inboxQuery.data.map((conversation) => (
            <Link
              className="message-inbox-item"
              to={`/messages/${conversation.id}`}
              key={conversation.id}
            >
              <span className="message-avatar" aria-hidden="true">
                {(conversation.otherParticipant.displayName || 'S').slice(0, 1).toUpperCase()}
              </span>
              <span className="message-inbox-content">
                <span className="message-inbox-title">
                  <strong>{conversation.otherParticipant.displayName || 'SwapCircle member'}</strong>
                  <time dateTime={conversation.updatedAt}>
                    {formatMessageDate(conversation.updatedAt)}
                  </time>
                </span>
                <span className="message-inbox-listing">{conversation.listing.title}</span>
                <span className="message-inbox-preview">
                  {conversation.lastMessage?.body ?? 'No messages yet'}
                </span>
              </span>
              {conversation.unreadCount > 0 && (
                <span className="message-unread-badge" aria-label={`${conversation.unreadCount} unread messages`}>
                  {conversation.unreadCount}
                </span>
              )}
            </Link>
          ))}
        </section>
      ) : (
        <section className="listing-empty messages-empty">
          <span className="empty-circle" aria-hidden="true">✉</span>
          <h2>Your conversations will appear here.</h2>
          <p>Find an item and message its owner to ask a question or discuss the details.</p>
          <Link className="button button-primary empty-listing-cta" to="/discover">
            Browse items <span aria-hidden="true">→</span>
          </Link>
        </section>
      )}
    </main>
  );
}
