import { useState } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, X } from 'lucide-react-native';
import { ErrorState, Header, LoadingState, Typography } from '@/components/ui';
import {
  APP_CARD_BG,
  APP_DARK_BG,
  APP_DARK_MUTED,
  APP_DARK_SURFACE,
} from '@/constants/app-surface';
import { useAdminUserEvent } from '@/hooks/admin/useAdminUsers';
import { formatCurrencyAmount } from '@/lib/currencies';
import type { EventTicket, MyEventDetail } from '@/services/events/types';
import { colors, radius, spacing } from '@/theme/tokens';

function formatEventDate(value: string): string {
  if (!value) return '—';
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${month}/${day}/${parsed.getFullYear()}`;
}

function formatMoney(value: string | null | undefined, currency: string): string {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return '—';
  const amount = Number(trimmed.replace(/,/g, ''));
  if (!Number.isFinite(amount)) return trimmed;
  return formatCurrencyAmount(amount, currency);
}

function formatSeat(ticket: EventTicket, ticketMode: string): string {
  if (ticketMode === 'ga') {
    return ticket.section.trim() || 'General admission';
  }
  const parts = [
    ticket.section.trim() ? `Section ${ticket.section.trim()}` : '',
    ticket.row?.trim() ? `Row ${ticket.row.trim()}` : '',
    ticket.seat?.trim() ? `Seat ${ticket.seat.trim()}` : '',
  ].filter(Boolean);
  return parts.join(' · ') || 'Seat';
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Typography style={{ color: APP_DARK_MUTED, fontSize: 12, fontWeight: '600' }}>
        {label}
      </Typography>
      <Typography style={{ color: colors.white, fontSize: 15, fontWeight: '600' }}>
        {value}
      </Typography>
    </View>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View
      style={{
        backgroundColor: APP_CARD_BG,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: APP_DARK_SURFACE,
        padding: spacing.xl,
        gap: spacing.md,
      }}
    >
      <Typography style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>
        {title}
      </Typography>
      {children}
    </View>
  );
}

export default function AdminEventDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const params = useLocalSearchParams<{ id: string; userId: string }>();
  const userId = typeof params.userId === 'string' ? params.userId : undefined;
  const eventId = typeof params.id === 'string' ? params.id : undefined;
  const eventQuery = useAdminUserEvent(userId, eventId);
  const [seatMapOpen, setSeatMapOpen] = useState(false);
  const [seatMapFailed, setSeatMapFailed] = useState(false);

  const backAction = (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.back()}
      hitSlop={8}
      style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
    >
      <ChevronLeft size={24} color={colors.white} strokeWidth={2.2} />
    </Pressable>
  );

  if (eventQuery.isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: APP_DARK_BG }}>
        <Header title="Event details" leftAction={backAction} />
        <LoadingState inverted message="Loading event…" />
      </View>
    );
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <View style={{ flex: 1, backgroundColor: APP_DARK_BG }}>
        <Header title="Event details" leftAction={backAction} />
        <ErrorState
          inverted
          title="Event not found"
          message="This event may have been removed."
          onRetry={() => void eventQuery.refetch()}
        />
      </View>
    );
  }

  const event = eventQuery.data;
  const seatMapUrl = event.seatMapUrl.trim();

  return (
    <View style={{ flex: 1, backgroundColor: APP_DARK_BG }}>
      <Header title="Event details" leftAction={backAction} />
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing['3xl'] + insets.bottom,
          gap: spacing.lg,
        }}
      >
        <EventSummary event={event} />
        <SectionCard title="Price">
          <DetailRow label="Ticket price" value={formatMoney(event.price, event.currency)} />
          <DetailRow label="Fee" value={formatMoney(event.fee, event.currency)} />
          <DetailRow label="Currency" value={event.currency || 'USD'} />
          <DetailRow label="Sale" value={event.saleLabel.trim() || '—'} />
        </SectionCard>
        <SectionCard title="Seats">
          <DetailRow
            label="Tickets"
            value={`${event.tickets.length} ${event.ticketMode === 'ga' ? 'general admission' : 'seated'}`}
          />
          {event.tickets.map((ticket, index) => (
            <Typography
              key={`${ticket.section}-${ticket.row}-${ticket.seat}-${index}`}
              style={{ color: colors.white, fontSize: 15, fontWeight: '600' }}
            >
              {formatSeat(ticket, event.ticketMode)}
            </Typography>
          ))}
        </SectionCard>
        <SectionCard title="Seat map">
          {seatMapUrl && !seatMapFailed ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View seat map"
              onPress={() => setSeatMapOpen(true)}
            >
              <Image
                source={{ uri: seatMapUrl }}
                style={{
                  width: '100%',
                  height: 220,
                  borderRadius: radius.md,
                  backgroundColor: APP_DARK_BG,
                }}
                contentFit="contain"
                onError={() => setSeatMapFailed(true)}
              />
            </Pressable>
          ) : (
            <Typography style={{ color: APP_DARK_MUTED, fontSize: 14, lineHeight: 20 }}>
              {seatMapUrl
                ? 'The seat map image could not be loaded.'
                : 'No seat map was saved for this event.'}
            </Typography>
          )}
        </SectionCard>
      </ScrollView>

      <Modal
        visible={seatMapOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSeatMapOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.72)',
            justifyContent: 'center',
            padding: spacing.lg,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close seat map"
            onPress={() => setSeatMapOpen(false)}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
          />
          <View
            style={{
              backgroundColor: APP_CARD_BG,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: APP_DARK_SURFACE,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
              }}
            >
              <Typography style={{ color: colors.white, fontSize: 16, fontWeight: '700' }}>
                Seat map
              </Typography>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={8}
                onPress={() => setSeatMapOpen(false)}
              >
                <X size={18} color={APP_DARK_MUTED} strokeWidth={2.2} />
              </Pressable>
            </View>
            <Image
              source={{ uri: seatMapUrl }}
              style={{ width: '100%', height: Math.min(420, screenHeight * 0.55) }}
              contentFit="contain"
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

function EventSummary({ event }: { event: MyEventDetail }) {
  return (
    <View
      style={{
        backgroundColor: APP_CARD_BG,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: APP_DARK_SURFACE,
        overflow: 'hidden',
      }}
    >
      <Image
        source={{ uri: event.imageUrl }}
        style={{ width: '100%', height: 180 }}
        contentFit="cover"
      />
      <View style={{ padding: spacing.xl, gap: spacing.sm }}>
        <Typography style={{ color: colors.white, fontSize: 20, fontWeight: '700' }}>
          {event.name}
        </Typography>
        <Typography style={{ color: APP_DARK_MUTED, fontSize: 14 }}>{event.venue}</Typography>
        <Typography style={{ color: colors.neutral[300], fontSize: 14 }}>
          {formatEventDate(event.eventDate)}
          {event.eventTime ? ` · ${event.eventTime}` : ''}
        </Typography>
        {event.orderNumber.trim() ? (
          <Typography style={{ color: colors.neutral[400], fontSize: 13 }}>
            Order {event.orderNumber}
          </Typography>
        ) : null}
        {event.entrance.trim() ? (
          <Typography style={{ color: colors.neutral[400], fontSize: 13 }}>
            Entrance {event.entrance.trim()}
          </Typography>
        ) : null}
      </View>
    </View>
  );
}
