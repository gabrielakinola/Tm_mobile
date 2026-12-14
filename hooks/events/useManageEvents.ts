import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  deleteEventRequest,
  getMyEventsRequest,
  setEventHiddenRequest,
  updateEventRequest,
} from '@/services/events/events.api';
import type { EventListStatus, UpdateEventInput } from '@/services/events/types';

export const MANAGE_EVENTS_PAGE_SIZE = 20;

export function manageEventsQueryKey(status: EventListStatus, search: string) {
  return ['events', 'manage', status, search] as const;
}

export function useManageEvents(status: EventListStatus, search: string) {
  const normalizedSearch = search.trim();

  return useInfiniteQuery({
    queryKey: manageEventsQueryKey(status, normalizedSearch),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getMyEventsRequest(
        {
          status,
          search: normalizedSearch || undefined,
          page: pageParam,
          limit: MANAGE_EVENTS_PAGE_SIZE,
          includeHidden: true,
        },
        signal,
      ),
    getNextPageParam: (lastPage) => {
      if (lastPage.page == null || lastPage.limit == null) {
        return undefined;
      }
      const loaded = lastPage.page * lastPage.limit;
      if (loaded >= lastPage.total) {
        return undefined;
      }
      return lastPage.page + 1;
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEventInput }) =>
      updateEventRequest(id, input),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['events', variables.id] });
    },
  });
}

export function useSetEventHidden() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) =>
      setEventHiddenRequest(id, hidden),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['events', variables.id] });
    },
  });
}

export interface SetEventsHiddenResult {
  updated: number;
  failed: string[];
  hidden: boolean;
}

export function useSetEventsHidden() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      ids,
      hidden,
    }: {
      ids: string[];
      hidden: boolean;
    }): Promise<SetEventsHiddenResult> => {
      const uniqueIds = [...new Set(ids.filter(Boolean))];
      if (uniqueIds.length === 0) {
        return { updated: 0, failed: [], hidden };
      }

      const results = await Promise.allSettled(
        uniqueIds.map((id) => setEventHiddenRequest(id, hidden)),
      );
      const failed = uniqueIds.filter((_, index) => results[index]?.status === 'rejected');
      const updated = uniqueIds.length - failed.length;

      if (updated === 0) {
        const reason = results.find((result) => result.status === 'rejected');
        throw reason?.status === 'rejected' ? reason.reason : new Error('Could not update events.');
      }

      return { updated, failed, hidden };
    },
    onSuccess: async (result) => {
      if (result.updated === 0) return;
      await queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export interface DeleteEventsResult {
  deleted: number;
  failed: string[];
}

async function deleteEvents(ids: string[]): Promise<DeleteEventsResult> {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  if (uniqueIds.length === 0) {
    return { deleted: 0, failed: [] };
  }

  const results = await Promise.allSettled(uniqueIds.map((id) => deleteEventRequest(id)));
  const failed = uniqueIds.filter((_, index) => results[index]?.status === 'rejected');
  const deleted = uniqueIds.length - failed.length;

  if (deleted === 0) {
    const reason = results.find((result) => result.status === 'rejected');
    throw reason?.status === 'rejected' ? reason.reason : new Error('Could not delete events.');
  }

  return { deleted, failed };
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteEventRequest(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['transfers'] });
    },
  });
}

export function useDeleteEvents() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => deleteEvents(ids),
    onSuccess: async (result) => {
      if (result.deleted === 0) return;
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['transfers'] });
    },
  });
}
