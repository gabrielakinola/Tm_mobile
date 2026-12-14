import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CalendarDays, ChevronLeft, Eye, EyeOff, Search, Trash2 } from 'lucide-react-native';
import {
  ConfirmModal,
  EmptyState,
  ErrorState,
  Header,
  KeyboardAwareTextInput,
  Typography,
} from '@/components/ui';
import {
  APP_CARD_BG,
  APP_DARK_BG,
  APP_DARK_MUTED,
  APP_DARK_SURFACE,
} from '@/constants/app-surface';
import { ManageEventCard } from '@/features/manage-events/components/ManageEventCard';
import { ManageEventsListSkeleton } from '@/features/manage-events/components/ManageEventCardSkeleton';
import { ManageEventsTabs } from '@/features/manage-events/components/ManageEventsTabs';
import {
  useDeleteEvents,
  useManageEvents,
  useSetEventHidden,
  useSetEventsHidden,
} from '@/hooks/events/useManageEvents';
import { getDeleteEventErrorMessage } from '@/lib/event-errors';
import type { EventListStatus } from '@/services/events/types';
import { colors, radius, spacing } from '@/theme/tokens';

const SEARCH_DEBOUNCE_MS = 400;

export default function ManageEventsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<EventListStatus>('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[] | null>(null);
  const [pendingDeleteFromSelection, setPendingDeleteFromSelection] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const deleteMutation = useDeleteEvents();
  const setHiddenMutation = useSetEventHidden();
  const setEventsHiddenMutation = useSetEventsHidden();

  const debouncedSearchRef = useRef(debouncedSearch);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim();
      if (debouncedSearchRef.current === next) return;
      debouncedSearchRef.current = next;
      setDebouncedSearch(next);
      setSelecting(false);
      setSelectedIds([]);
      setPendingDeleteIds(null);
      setPendingDeleteFromSelection(false);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query = useManageEvents(status, debouncedSearch);

  const events = useMemo(
    () => query.data?.pages.flatMap((page) => page.events) ?? [],
    [query.data],
  );

  const firstPage = query.data?.pages[0];
  const allCount = firstPage?.allCount ?? 0;
  const upcomingCount = firstPage?.upcomingCount ?? 0;
  const pastCount = firstPage?.pastCount ?? 0;

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const loadedIds = useMemo(() => events.map((event) => event.id), [events]);
  const allLoadedSelected = loadedIds.length > 0 && loadedIds.every((id) => selectedIdSet.has(id));

  const exitSelection = () => {
    setSelecting(false);
    setSelectedIds([]);
  };

  const allSelectedHidden =
    selectedIds.length > 0 &&
    selectedIds.every((id) => events.find((event) => event.id === id)?.hidden === true);
  const selectionBusy = deleteMutation.isPending || setEventsHiddenMutation.isPending;

  const toggleSelected = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const toggleSelectAllLoaded = () => {
    setSelectedIds((current) => {
      if (allLoadedSelected) {
        const loaded = new Set(loadedIds);
        return current.filter((id) => !loaded.has(id));
      }
      return [...new Set([...current, ...loadedIds])];
    });
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteIds?.length || deleteMutation.isPending) return;
    deleteMutation.mutate(pendingDeleteIds, {
      onSuccess: (result) => {
        setPendingDeleteIds(null);
        if (result.failed.length > 0) {
          setSelecting(true);
          setSelectedIds(result.failed);
          Alert.alert(
            'Some events were not deleted',
            `${result.deleted} deleted. ${result.failed.length} could not be deleted. Those events are still selected.`,
          );
          return;
        }
        setSelectedIds([]);
        setSelecting(false);
        setPendingDeleteFromSelection(false);
      },
      onError: (error) => {
        Alert.alert('Delete failed', getDeleteEventErrorMessage(error));
      },
    });
  };

  const handleHideSelected = () => {
    if (selectedIds.length === 0 || selectionBusy) return;
    const hidden = !allSelectedHidden;
    setEventsHiddenMutation.mutate(
      { ids: selectedIds, hidden },
      {
        onSuccess: (result) => {
          if (result.failed.length > 0) {
            setSelecting(true);
            setSelectedIds(result.failed);
            Alert.alert(
              hidden ? 'Some events were not hidden' : 'Some events were not unhidden',
              `${result.updated} updated. ${result.failed.length} could not be updated. Those events are still selected.`,
            );
            return;
          }
          setSelectedIds([]);
          setSelecting(false);
        },
        onError: () => {
          Alert.alert(
            'Update failed',
            hidden
              ? 'Could not hide the selected events.'
              : 'Could not unhide the selected events.',
          );
        },
      },
    );
  };

  const pendingDeleteCount = pendingDeleteIds?.length ?? 0;
  const pendingDeleteName =
    pendingDeleteCount === 1
      ? (events.find((event) => event.id === pendingDeleteIds?.[0])?.name ?? 'this event')
      : null;
  const selectionDeleteTitle = `${pendingDeleteCount} event${pendingDeleteCount === 1 ? '' : 's'} selected`;
  const selectionDeleteMessage =
    pendingDeleteCount === 1
      ? 'Are you sure you want to delete this event? This permanently deletes the event, its tickets, and related transfer history.'
      : 'Are you sure you want to delete these events? This permanently deletes the events, their tickets, and related transfer history.';

  // Skeletons for initial load + filter/search changes (not pull-to-refresh or next page).
  const showListSkeleton = query.isFetching && !query.isFetchingNextPage && !query.isRefetching;

  return (
    <View style={{ flex: 1, backgroundColor: APP_DARK_BG }}>
      <Header
        leftAction={
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            hitSlop={8}
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
          >
            <ChevronLeft size={24} color={colors.white} strokeWidth={2.2} />
          </Pressable>
        }
        title={selecting ? `${selectedIds.length} selected` : 'Manage events'}
        rightAction={
          events.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              disabled={deleteMutation.isPending}
              onPress={() => {
                if (selecting) {
                  exitSelection();
                  return;
                }
                setSelecting(true);
              }}
              hitSlop={8}
              style={{ minHeight: 40, justifyContent: 'center', paddingLeft: spacing.sm }}
            >
              <Typography style={{ color: colors.pulse[300], fontSize: 15, fontWeight: '700' }}>
                {selecting ? 'Cancel' : 'Select'}
              </Typography>
            </Pressable>
          ) : null
        }
      />

      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            backgroundColor: APP_CARD_BG,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: APP_DARK_SURFACE,
            paddingHorizontal: spacing.md,
            minHeight: 44,
          }}
        >
          <Search size={18} color={APP_DARK_MUTED} strokeWidth={2} />
          <KeyboardAwareTextInput
            containerStyle={{ flex: 1 }}
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search by event name or venue"
            placeholderTextColor={APP_DARK_MUTED}
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              flex: 1,
              color: colors.white,
              fontSize: 15,
              paddingVertical: spacing.sm,
            }}
          />
        </View>

        <ManageEventsTabs
          activeTab={status}
          allCount={allCount}
          upcomingCount={upcomingCount}
          pastCount={pastCount}
          onChange={(next) => {
            if (next === status) return;
            setStatus(next);
            setSelecting(false);
            setSelectedIds([]);
            setPendingDeleteIds(null);
            setPendingDeleteFromSelection(false);
          }}
        />

        {selecting ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Pressable accessibilityRole="button" onPress={toggleSelectAllLoaded} hitSlop={8}>
              <Typography style={{ color: colors.pulse[300], fontSize: 14, fontWeight: '700' }}>
                {allLoadedSelected ? 'Deselect all' : 'Select all'}
              </Typography>
            </Pressable>
            <Typography style={{ color: APP_DARK_MUTED, fontSize: 13 }}>
              {selectedIds.length} selected
            </Typography>
          </View>
        ) : null}
      </View>

      {showListSkeleton ? (
        <ManageEventsListSkeleton />
      ) : query.isError && events.length === 0 ? (
        <ErrorState inverted onRetry={() => void query.refetch()} />
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: spacing['3xl'] + insets.bottom + (selecting ? 72 : 0),
            flexGrow: 1,
            gap: spacing.md,
          }}
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching && !query.isFetchingNextPage}
              onRefresh={() => void query.refetch()}
              tintColor={colors.pulse[600]}
            />
          }
          renderItem={({ item }) => (
            <ManageEventCard
              event={item}
              onView={() => router.push(`/my-events/${item.id}`)}
              onReceipt={() => router.push(`/my-events/receipt/${item.id}`)}
              onEdit={() => router.push(`/create-event?id=${item.id}`)}
              onToggleHidden={() =>
                setHiddenMutation.mutate({
                  id: item.id,
                  hidden: !item.hidden,
                })
              }
              onDelete={() => {
                setPendingDeleteFromSelection(false);
                setPendingDeleteIds([item.id]);
              }}
              selecting={selecting}
              selected={selectedIdSet.has(item.id)}
              onToggleSelected={() => toggleSelected(item.id)}
              togglingHidden={
                setHiddenMutation.isPending && setHiddenMutation.variables?.id === item.id
              }
              deleting={
                deleteMutation.isPending && (deleteMutation.variables?.includes(item.id) ?? false)
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              inverted
              icon={CalendarDays}
              title={debouncedSearch ? 'No matching events' : 'No events yet'}
              description={
                debouncedSearch
                  ? 'Try a different name or venue.'
                  : 'Create an event from Watchlist to manage it here.'
              }
            />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) {
              void query.fetchNextPage();
            }
          }}
          ListFooterComponent={
            query.isFetchingNextPage ? (
              <View style={{ paddingVertical: spacing.lg, alignItems: 'center' }}>
                <ActivityIndicator color={colors.pulse[600]} />
              </View>
            ) : query.hasNextPage ? (
              <Typography
                style={{
                  textAlign: 'center',
                  color: APP_DARK_MUTED,
                  fontSize: 12,
                  paddingVertical: spacing.sm,
                }}
              >
                Scroll for more
              </Typography>
            ) : null
          }
        />
      )}

      {selecting ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            flexDirection: 'row',
            justifyContent: 'center',
            gap: spacing.xl,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: spacing.md + insets.bottom,
            backgroundColor: APP_DARK_BG,
            borderTopWidth: 1,
            borderTopColor: APP_DARK_SURFACE,
          }}
        >
          <SelectionBarAction
            label="Delete"
            disabled={selectedIds.length === 0 || selectionBusy}
            loading={deleteMutation.isPending}
            destructive
            onPress={() => {
              setPendingDeleteFromSelection(true);
              setPendingDeleteIds(selectedIds);
            }}
            icon={<Trash2 size={22} color={colors.error[500]} strokeWidth={2.2} />}
          />
          <SelectionBarAction
            label={allSelectedHidden ? 'Unhide' : 'Hide'}
            disabled={selectedIds.length === 0 || selectionBusy}
            loading={setEventsHiddenMutation.isPending}
            onPress={handleHideSelected}
            icon={
              allSelectedHidden ? (
                <Eye size={22} color={colors.pulse[400]} strokeWidth={2.2} />
              ) : (
                <EyeOff size={22} color={colors.pulse[400]} strokeWidth={2.2} />
              )
            }
          />
        </View>
      ) : null}

      <ConfirmModal
        visible={pendingDeleteCount > 0}
        title={
          pendingDeleteFromSelection
            ? selectionDeleteTitle
            : pendingDeleteCount > 1
              ? 'Delete events?'
              : 'Delete event?'
        }
        message={
          pendingDeleteFromSelection
            ? selectionDeleteMessage
            : pendingDeleteName
              ? `Remove “${pendingDeleteName}”? This permanently deletes the event, its tickets, and related transfer history.`
              : pendingDeleteCount > 1
                ? `Remove ${pendingDeleteCount} events? This permanently deletes the events, their tickets, and related transfer history.`
                : ''
        }
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setPendingDeleteIds(null);
            setPendingDeleteFromSelection(false);
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </View>
  );
}

function SelectionBarAction({
  label,
  icon,
  onPress,
  disabled = false,
  loading = false,
  destructive = false,
}: {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  destructive?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={{
        width: 52,
        height: 52,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: destructive ? 'rgba(239, 68, 68, 0.18)' : APP_DARK_SURFACE,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {loading ? (
        <ActivityIndicator color={destructive ? colors.error[500] : colors.pulse[400]} />
      ) : (
        icon
      )}
    </Pressable>
  );
}
