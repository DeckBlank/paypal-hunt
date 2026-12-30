interface ImportMetaEnv {
  readonly PUBLIC_API_URL: string;
  readonly PUBLIC_GOOGLE_CLIENT_ID: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module 'virtual:pwa-register' {
  export function registerSW(options?: { immediate?: boolean }): (reload?: boolean) => Promise<void>;
}
declare module 'virtual:pwa-info' {
  export const pwaInfo: { webManifest: { linkTag: string } } | undefined;
}
