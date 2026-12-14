import { Pressable, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Image as ImageIcon, Link2 } from 'lucide-react-native';
import { useKeyboardAwareInputFocus } from '@/components/ui/KeyboardAwareScrollView';
import { Typography } from '@/components/ui/Typography';
import {
  APP_CARD_BG,
  APP_DARK_MUTED,
  APP_DARK_SURFACE,
  APP_INPUT_BG,
} from '@/constants/app-surface';
import { colors, radius, spacing } from '@/theme/tokens';

export interface FormFieldProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  containerStyle?: ViewStyle;
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
}

export function FormField({
  label,
  hint,
  error,
  required,
  containerStyle,
  leftAddon,
  rightAddon,
  style,
  onFocus,
  ...props
}: FormFieldProps) {
  const hasError = Boolean(error);
  const { containerRef, onFocus: handleFocus } = useKeyboardAwareInputFocus(onFocus);

  return (
    <View style={[{ gap: spacing.xs }, containerStyle]}>
      {label ? (
        <Typography style={{ color: colors.white, fontSize: 14, fontWeight: '600' }}>
          {label}
          {required ? (
            <Typography style={{ color: colors.error[500], fontSize: 14, fontWeight: '600' }}>
              {' '}
              *
            </Typography>
          ) : null}
        </Typography>
      ) : null}
      <View
        ref={containerRef}
        collapsable={false}
        style={{
          minHeight: 42,
          borderWidth: 1,
          borderColor: hasError ? colors.error[500] : APP_DARK_SURFACE,
          borderRadius: radius.md,
          backgroundColor: APP_INPUT_BG,
          paddingHorizontal: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
        }}
      >
        {leftAddon}
        <TextInput
          placeholderTextColor={APP_DARK_MUTED}
          style={[
            {
              flex: 1,
              color: colors.white,
              fontSize: 14,
              paddingVertical: 10,
            },
            style,
          ]}
          onFocus={handleFocus}
          {...props}
        />
        {rightAddon}
      </View>
      {error ? (
        <Typography style={{ color: colors.error[500], fontSize: 12 }}>{error}</Typography>
      ) : hint ? (
        <Typography style={{ color: APP_DARK_MUTED, fontSize: 12 }}>{hint}</Typography>
      ) : null}
    </View>
  );
}

export interface OrderNumberFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
}

export function OrderNumberField({ value, onChangeText, error }: OrderNumberFieldProps) {
  const hasError = Boolean(error);
  const { containerRef, onFocus } = useKeyboardAwareInputFocus();

  return (
    <View style={{ gap: spacing.xs }}>
      <Typography style={{ color: colors.white, fontSize: 14, fontWeight: '600' }}>
        Order number
        <Typography style={{ color: colors.error[500], fontSize: 14, fontWeight: '600' }}>
          {' '}
          *
        </Typography>
      </Typography>
      <Typography style={{ color: APP_DARK_MUTED, fontSize: 12 }}>
        # is fixed; enter 2 digits, 6 digits, / then a 2-3 letter code (e.g. TX or FLO).
      </Typography>
      <View
        ref={containerRef}
        collapsable={false}
        style={{
          minHeight: 42,
          borderWidth: 1,
          borderColor: hasError ? colors.error[500] : APP_DARK_SURFACE,
          borderRadius: radius.md,
          backgroundColor: APP_INPUT_BG,
          flexDirection: 'row',
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: 42,
            backgroundColor: APP_DARK_SURFACE,
            borderRightWidth: 1,
            borderRightColor: APP_DARK_SURFACE,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography style={{ color: colors.white, fontWeight: '700', fontSize: 16 }}>
            #
          </Typography>
        </View>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="94-456485/FLO"
          placeholderTextColor={APP_DARK_MUTED}
          onFocus={onFocus}
          style={{
            flex: 1,
            color: colors.white,
            fontSize: 14,
            paddingHorizontal: spacing.md,
            paddingVertical: 10,
          }}
        />
      </View>
      {error ? (
        <Typography style={{ color: colors.error[500], fontSize: 12 }}>{error}</Typography>
      ) : null}
    </View>
  );
}

function isHttpUrl(value: string): boolean {
  return /^https?:\/\/\S+$/i.test(value.trim());
}

export function SeatMapUrlField({
  value,
  preview,
  onChangeText,
  onTogglePreview,
}: {
  value: string;
  preview: boolean;
  onChangeText: (value: string) => void;
  onTogglePreview: () => void;
}) {
  const canPreview = isHttpUrl(value);
  const showingImage = preview && canPreview;

  return (
    <View style={{ gap: spacing.xs }}>
      <Typography style={{ color: colors.white, fontSize: 14, fontWeight: '600' }}>
        Seat map image URL (optional)
      </Typography>
      {showingImage ? (
        <View
          style={{
            borderWidth: 1,
            borderColor: APP_DARK_SURFACE,
            borderRadius: radius.md,
            backgroundColor: APP_INPUT_BG,
            overflow: 'hidden',
          }}
        >
          <Image
            source={{ uri: value.trim() }}
            style={{ width: '100%', height: 200 }}
            contentFit="contain"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show seat map URL"
            onPress={onTogglePreview}
            hitSlop={6}
            style={{ position: 'absolute', top: spacing.sm, right: spacing.sm }}
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: radius.sm,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(0,0,0,0.55)',
              }}
            >
              <Link2 size={16} color={colors.white} strokeWidth={2.2} />
            </View>
          </Pressable>
        </View>
      ) : (
        <FormField
          value={value}
          onChangeText={onChangeText}
          placeholder="https://..."
          autoCapitalize="none"
          autoCorrect={false}
          rightAddon={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Preview seat map"
              disabled={!canPreview}
              onPress={onTogglePreview}
              hitSlop={6}
              style={{ opacity: canPreview ? 1 : 0.35 }}
            >
              <ImageIcon size={18} color={colors.pulse[400]} strokeWidth={2.2} />
            </Pressable>
          }
        />
      )}
      <Typography style={{ color: APP_DARK_MUTED, fontSize: 12 }}>
        Filled automatically when you use Ticketmaster lookup and a map is available.
      </Typography>
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <Typography
      style={{
        color: APP_DARK_MUTED,
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        marginBottom: spacing.sm,
      }}
    >
      {children}
    </Typography>
  );
}

export function FormCard({ children }: { children: React.ReactNode }) {
  return (
    <View
      style={{
        backgroundColor: APP_CARD_BG,
        borderRadius: radius.lg,
        padding: spacing.lg,
        gap: spacing.lg,
      }}
    >
      {children}
    </View>
  );
}
