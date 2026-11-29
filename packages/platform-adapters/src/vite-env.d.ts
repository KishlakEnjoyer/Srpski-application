/// <reference types="vite/client" />
interface ImportMeta {
  glob<T>(pattern: string): Record<string, () => Promise<T>>;
}
