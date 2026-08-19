import ImageKit from "imagekit";
import { env } from "../config.js";

/**
 * ImageKit-backed avatar storage.
 *
 * Configuration is optional and all-or-nothing: when no `IMAGEKIT_*` variable
 * is set, avatars are disabled (endpoints return 503, the dashboard hides the
 * upload UI). When only some are set it is a misconfiguration and boot fails —
 * a half-configured client would silently fail every upload with a confusing
 * auth error. Avatar uploads never hard-fail the API in production because a
 * third-party image service is an optional feature, not a boot dependency.
 */

const AVATAR_FOLDER = "avatars";

function readConfig(): {
  publicKey: string;
  privateKey: string;
  urlEndpoint: string;
} | null {
  const { IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT } =
    env;
  const defined = [
    IMAGEKIT_PUBLIC_KEY,
    IMAGEKIT_PRIVATE_KEY,
    IMAGEKIT_URL_ENDPOINT,
  ].filter((value) => value.length > 0).length;
  if (defined === 0) return null;
  if (defined !== 3) {
    throw new Error(
      "IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT must be set together (all three from the same ImageKit account).",
    );
  }
  return {
    publicKey: IMAGEKIT_PUBLIC_KEY,
    privateKey: IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: IMAGEKIT_URL_ENDPOINT,
  };
}

let client: ImageKit | null = null;

function getClient(): ImageKit {
  if (!client) {
    const config = readConfig();
    if (!config) {
      throw new Error("ImageKit is not configured.");
    }
    client = new ImageKit(config);
  }
  return client;
}

/** Whether avatar uploads are available (all three ImageKit vars set). */
export function isImageKitConfigured(): boolean {
  return readConfig() !== null;
}

/**
 * Uploads an avatar from a base64 data URL (`data:image/<ext>;base64,…`).
 * Returns the public URL and the ImageKit file id (needed to delete later).
 * The data URL is validated (MIME + size) by the caller before this is reached.
 */
export async function uploadAvatarImage(
  dataUrl: string,
): Promise<{ url: string; fileId: string }> {
  const config = readConfig();
  if (!config) {
    throw new AvatarNotConfiguredError();
  }
  const mime = dataUrl.slice(5, dataUrl.indexOf(";"));
  const extension = mime.split("/")[1];
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const response = await getClient().upload({
    file: base64,
    fileName: `${crypto.randomUUID()}.${extension}`,
    folder: AVATAR_FOLDER,
    useUniqueFileName: true,
  });
  return { url: response.url, fileId: response.fileId };
}

/**
 * Deletes an ImageKit file by id. Best-effort: the dashboard and the avatar
 * swap flow call this after the DB write, so a failed delete (already-removed
 * file, quota, transient outage) must not fail the request that triggered it.
 */
export async function deleteAvatarImage(fileId: string): Promise<void> {
  if (!fileId || !isImageKitConfigured()) return;
  try {
    await getClient().deleteFile(fileId);
  } catch {
    // Orphaned files are a storage concern, not a user-facing failure.
  }
}

/** Thrown when an avatar operation is attempted without ImageKit configured. */
export class AvatarNotConfiguredError extends Error {
  constructor() {
    super("Avatars are not configured on this server.");
    this.name = "AvatarNotConfiguredError";
  }
}