import { create } from "zustand";

interface FileManagerState {
  activeAccountId: string | null;
  currentPath: string;
  selectedPaths: string[];
  setActiveAccount: (id: string | null) => void;
  navigateTo: (path: string) => void;
  toggleSelected: (path: string) => void;
  setSelected: (paths: string[]) => void;
  clearSelection: () => void;
}

export const useFileManagerStore = create<FileManagerState>((set) => ({
  activeAccountId: null,
  currentPath: "/",
  selectedPaths: [],
  setActiveAccount: (id) => set({ activeAccountId: id, currentPath: "/", selectedPaths: [] }),
  navigateTo: (path) => set({ currentPath: path, selectedPaths: [] }),
  toggleSelected: (path) =>
    set((state) => ({
      selectedPaths: state.selectedPaths.includes(path)
        ? state.selectedPaths.filter((p) => p !== path)
        : [...state.selectedPaths, path],
    })),
  setSelected: (paths) => set({ selectedPaths: paths }),
  clearSelection: () => set({ selectedPaths: [] }),
}));
