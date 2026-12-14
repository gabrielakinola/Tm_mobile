import { useRef, useState } from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { MoreVertical, X } from 'lucide-react-native';
import { Typography } from '@/components/ui';
import { APP_CARD_BG, APP_DARK_MUTED, APP_DARK_SURFACE } from '@/constants/app-surface';
import { hapticLight } from '@/lib/haptics';
import { colors, radius, spacing } from '@/theme/tokens';

const MENU_WIDTH = 196;

export function EventOrderMenu({ seatMapUrl }: { seatMapUrl?: string }) {
  const anchorRef = useRef<View>(null);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [anchor, setAnchor] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [imageFailed, setImageFailed] = useState(false);
  const url = seatMapUrl?.trim() ?? '';

  const menuLeft = Math.min(
    Math.max(spacing.lg, anchor.x + anchor.width - MENU_WIDTH),
    screenWidth - MENU_WIDTH - spacing.lg,
  );

  const openMenu = () => {
    anchorRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
      setMenuOpen(true);
    });
  };

  const openSeatMap = () => {
    void hapticLight();
    setMenuOpen(false);
    setImageFailed(false);
    setViewerOpen(true);
  };

  return (
    <>
      <View ref={anchorRef} collapsable={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Order actions"
          hitSlop={8}
          onPress={openMenu}
        >
          <MoreVertical size={22} color={colors.white} />
        </Pressable>
      </View>

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <View style={{ flex: 1 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            onPress={() => setMenuOpen(false)}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
          />
          <View
            style={{
              position: 'absolute',
              top: anchor.y + anchor.height + spacing.xs,
              left: menuLeft,
              width: MENU_WIDTH,
              backgroundColor: APP_CARD_BG,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: APP_DARK_SURFACE,
              overflow: 'hidden',
            }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={openSeatMap}
              style={{
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
              }}
            >
              <Typography style={{ color: colors.white, fontSize: 15, fontWeight: '600' }}>
                View seat map
              </Typography>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={viewerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerOpen(false)}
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
            onPress={() => setViewerOpen(false)}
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
                onPress={() => setViewerOpen(false)}
              >
                <X size={18} color={APP_DARK_MUTED} strokeWidth={2.2} />
              </Pressable>
            </View>
            {url && !imageFailed ? (
              <Image
                source={{ uri: url }}
                style={{ width: '100%', height: Math.min(420, screenHeight * 0.55) }}
                contentFit="contain"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <Typography
                style={{
                  color: APP_DARK_MUTED,
                  fontSize: 14,
                  lineHeight: 20,
                  paddingHorizontal: spacing.lg,
                  paddingBottom: spacing.lg,
                }}
              >
                {url
                  ? 'The seat map image could not be loaded.'
                  : 'No seat map was saved for this event.'}
              </Typography>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}
