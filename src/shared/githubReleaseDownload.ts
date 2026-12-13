/**
 * githubReleaseDownload.ts — Resolves and triggers download of the latest
 * SmartNoteAI Windows setup (.exe) directly from GitHub Releases.
 */

export const GITHUB_REPO_OWNER = 'sgr-m';
export const GITHUB_REPO_NAME = 'SmartNoteAI';
export const LATEST_RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;
export const LATEST_RELEASE_PAGE_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest`;
export const FALLBACK_SETUP_EXE_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/releases/latest/download/SmartNoteAI.Setup.2.1.0.exe`;

export interface LatestInstallerInfo {
  versionTag: string;
  fileName: string;
  downloadUrl: string;
  sizeBytes?: number;
  releaseUrl: string;
}

let cachedInstallerPromise: Promise<LatestInstallerInfo> | null = null;

export function formatInstallerSize(sizeBytes?: number): string {
  if (!sizeBytes || sizeBytes <= 0) return '~220 MB';
  const mb = sizeBytes / (1024 * 1024);
  return `${Math.round(mb)} MB`;
}

/**
 * Fetches latest Windows .exe release asset metadata from GitHub Releases API.
 * Falls back gracefully to the canonical latest download URL if offline or rate-limited.
 */
export function fetchLatestWindowsInstaller(forceRefresh = false): Promise<LatestInstallerInfo> {
  if (cachedInstallerPromise && !forceRefresh) {
    return cachedInstallerPromise;
  }

  cachedInstallerPromise = (async (): Promise<LatestInstallerInfo> => {
    const fallback: LatestInstallerInfo = {
      versionTag: 'v2.1.0',
      fileName: 'SmartNoteAI.Setup.2.1.0.exe',
      downloadUrl: FALLBACK_SETUP_EXE_URL,
      releaseUrl: LATEST_RELEASE_PAGE_URL,
    };

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(LATEST_RELEASE_API_URL, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        return fallback;
      }

      const data = (await res.json()) as {
        tag_name?: string;
        html_url?: string;
        assets?: Array<{ name?: string; browser_download_url?: string; size?: number }>;
      };

      const exeAsset = Array.isArray(data.assets)
        ? data.assets.find(
            (a) =>
              typeof a.name === 'string' &&
              a.name.toLowerCase().endsWith('.exe') &&
              !a.name.toLowerCase().includes('uninstaller')
          )
        : undefined;

      if (exeAsset?.browser_download_url) {
        return {
          versionTag: data.tag_name || fallback.versionTag,
          fileName: exeAsset.name || fallback.fileName,
          downloadUrl: exeAsset.browser_download_url,
          sizeBytes: exeAsset.size,
          releaseUrl: data.html_url || LATEST_RELEASE_PAGE_URL,
        };
      }

      return {
        ...fallback,
        versionTag: data.tag_name || fallback.versionTag,
        releaseUrl: data.html_url || LATEST_RELEASE_PAGE_URL,
      };
    } catch {
      return fallback;
    }
  })();

  return cachedInstallerPromise;
}

/**
 * Resolves the latest GitHub setup (.exe) and triggers a direct file download.
 */
export async function downloadLatestWindowsSetup(): Promise<LatestInstallerInfo> {
  const info = await fetchLatestWindowsInstaller();
  const doc = (globalThis as { document?: any }).document;
  if (doc) {
    const a = doc.createElement('a');
    a.href = info.downloadUrl;
    a.download = info.fileName;
    a.rel = 'noopener noreferrer';
    doc.body.appendChild(a);
    a.click();
    doc.body.removeChild(a);
  }
  return info;
}
