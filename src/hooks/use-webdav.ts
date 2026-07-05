import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function dirQueryKey(accountId: string, path: string) {
  return ["webdav", accountId, "dir", path] as const;
}

export function useDirectoryListing(accountId: string | null, path: string) {
  return useQuery({
    queryKey: dirQueryKey(accountId ?? "", path),
    queryFn: () => api.listDir(accountId as string, path),
    enabled: Boolean(accountId),
  });
}

function useInvalidateDir(accountId: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: ["webdav", accountId, "dir"] });
}

export function useMkdir(accountId: string) {
  const invalidate = useInvalidateDir(accountId);
  return useMutation({
    mutationFn: (path: string) => api.mkdir(accountId, path),
    onSuccess: invalidate,
  });
}

export function useDeleteEntry(accountId: string) {
  const invalidate = useInvalidateDir(accountId);
  return useMutation({
    mutationFn: (path: string) => api.remove(accountId, path),
    onSuccess: invalidate,
  });
}

export function useMoveEntry(accountId: string) {
  const invalidate = useInvalidateDir(accountId);
  return useMutation({
    mutationFn: ({ from, to }: { from: string; to: string }) =>
      api.move(accountId, from, to),
    onSuccess: invalidate,
  });
}

export function useCopyEntry(accountId: string) {
  const invalidate = useInvalidateDir(accountId);
  return useMutation({
    mutationFn: ({ from, to }: { from: string; to: string }) =>
      api.copy(accountId, from, to),
    onSuccess: invalidate,
  });
}

export function useUploadFile(accountId: string) {
  const invalidate = useInvalidateDir(accountId);
  return useMutation({
    mutationFn: ({ localPath, remotePath }: { localPath: string; remotePath: string }) =>
      api.uploadFile(accountId, localPath, remotePath),
    onSuccess: invalidate,
  });
}

export function useDownloadFile(accountId: string) {
  return useMutation({
    mutationFn: ({ remotePath, localPath }: { remotePath: string; localPath: string }) =>
      api.downloadFile(accountId, remotePath, localPath),
  });
}
