import { useRef } from 'react';
import { Pressable, Image as RNImage, useWindowDimensions, View } from 'react-native';
import { BlurTargetView, BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import ticketIcon from '@/assets/icons/ticket.png';
import { TicketmasterText } from '@/components/ui/TicketmasterText';
import { Typography } from '@/components/ui/Typography';
import { APP_DARK_BG } from '@/constants/app-surface';
import { EventDateBadgeOverlay } from '@/features/my-events/components/EventDateBadgeOverlay';
import type { MyEventSummary } from '@/services/events/types';
import { colors, spacing } from '@/theme/tokens';

export const MY_EVENT_CARD_SIDE_MARGIN = spacing.lg;
export const MY_EVENT_CARD_GAP = spacing.xl;
export const MY_EVENT_IMAGE_ASPECT_RATIO = 1.28;

export const MY_EVENT_CARD_DARK_BG = '#262626';
const TICKETS_CARD_DETAILS_BG = APP_DARK_BG;
const CARD_DIVIDER = '#7E776B';
const VENUE_COLOR = '#C8C8C8';
const VENUE_FONT_SIZE = 15;
const VIEW_TICKETS_BLUE = '#004FDE';
const VIEW_TICKETS_HEIGHT = 44;
/** Drawn past the row so the side strips show the photo, not the page background. */
const EVENT_BACKDROP_BLEED = 48;

export interface MyEventCardProps {
  event: MyEventSummary;
  onPress?: () => void;
  onViewTickets?: () => void;
}

export function getMyEventCardWidth(screenWidth: number): number {
  return screenWidth - MY_EVENT_CARD_SIDE_MARGIN * 2;
}

export function getMyEventImageHeight(cardWidth: number): number {
  return Math.max(0, Math.round(cardWidth / MY_EVENT_IMAGE_ASPECT_RATIO - MY_EVENT_CARD_GAP));
}

export function MyEventCard({ event, onPress, onViewTickets }: MyEventCardProps) {
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = getMyEventCardWidth(screenWidth);
  const imageHeight = getMyEventImageHeight(cardWidth);
  const ticketCount = event.ticketCount ?? 0;
  const backdropTargetRef = useRef<View>(null);

  return (
    <View style={{ width: screenWidth, overflow: 'hidden' }}>
      <BlurTargetView
        ref={backdropTargetRef}
        collapsable={false}
        style={{
          position: 'absolute',
          top: -EVENT_BACKDROP_BLEED,
          right: -EVENT_BACKDROP_BLEED,
          bottom: -EVENT_BACKDROP_BLEED,
          left: -EVENT_BACKDROP_BLEED,
        }}
      >
        <Image
          source={{ uri: event.imageUrl }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
        />
      </BlurTargetView>
      <BlurView
        blurTarget={backdropTargetRef}
        intensity={80}
        tint="default"
        blurMethod="dimezisBlurView"
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      <View
        style={{
          width: cardWidth,
          alignSelf: 'center',
          marginBottom: MY_EVENT_CARD_SIDE_MARGIN,
        }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => ({
            opacity: pressed ? 0.96 : 1,
          })}
        >
          <View>
            <View style={{ position: 'relative' }}>
              <Image
                source={{ uri: event.imageUrl }}
                style={{
                  width: cardWidth,
                  height: imageHeight,
                }}
                contentFit="cover"
                transition={200}
              />

              <EventDateBadgeOverlay
                eventDate={event.eventDate}
                eventTime={event.eventTime}
                containerWidth={cardWidth}
                layout="card"
                shrinkToFit
                style={{ backgroundColor: TICKETS_CARD_DETAILS_BG }}
              />
            </View>

            <View
              style={{
                backgroundColor: TICKETS_CARD_DETAILS_BG,
                paddingHorizontal: spacing.lg,
                paddingTop: spacing.lg,
                paddingBottom: spacing.lg,
              }}
            >
              <Typography
                style={{
                  color: colors.white,
                  fontSize: 30,
                  lineHeight: 36,
                  fontWeight: '800',
                  letterSpacing: 0.1,
                  textTransform: 'uppercase',
                }}
              >
                {event.name}
              </Typography>

              <View
                style={{
                  marginTop: spacing.md,
                  width: '50%',
                  height: 3,
                  backgroundColor: CARD_DIVIDER,
                }}
              />

              <View
                style={{
                  marginTop: spacing.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.md,
                }}
              >
                <TicketmasterText
                  fontSize={VENUE_FONT_SIZE}
                  color={VENUE_COLOR}
                  numberOfLines={1}
                  containerStyle={{ flex: 1 }}
                  style={{
                    flexShrink: 1,
                    color: VENUE_COLOR,
                    fontSize: VENUE_FONT_SIZE,
                    lineHeight: 20,
                    fontWeight: '400',
                  }}
                >
                  {event.venue}
                </TicketmasterText>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 1,
                  }}
                  accessibilityLabel={`${ticketCount} tickets`}
                >
                  <RNImage
                    source={ticketIcon}
                    style={{ width: 22, height: 22 }}
                    resizeMode="contain"
                  />
                  <Typography style={{ color: colors.white, fontSize: 15, fontWeight: '700' }}>
                    x{ticketCount}
                  </Typography>
                </View>
              </View>
            </View>
          </View>
        </Pressable>

        <View style={{ backgroundColor: TICKETS_CARD_DETAILS_BG }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View tickets"
            onPress={onViewTickets}
            style={{ height: VIEW_TICKETS_HEIGHT }}
          >
            <View
              style={{
                flex: 1,
                backgroundColor: VIEW_TICKETS_BLUE,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Typography
                style={{
                  color: colors.white,
                  fontSize: 16,
                  lineHeight: 20,
                  fontWeight: '700',
                  textAlign: 'center',
                }}
              >
                View Tickets
              </Typography>
            </View>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
