import { Share } from 'react-native';
import { APP_SCHEME } from './deepLinks';
import { APP_DOWNLOAD_URL } from './reviewPrompt';
import { SAFE_WEB_ORIGIN } from '../utils/safeLinks';

function nativeUrl(path = ''): string {
  const clean = path.replace(/^\/+/, '').replace(/\/+$/, '');
  return clean ? `${APP_SCHEME}://${clean}` : `${APP_SCHEME}://`;
}

export async function shareApp(): Promise<void> {
  const message =
    `Track karo. Dub dhundo. Fandom se judо.\n` +
    `ZyniVerse: ${SAFE_WEB_ORIGIN}\n` +
    `Get the app: ${APP_DOWNLOAD_URL}`;
  try {
    await Share.share({ message, title: 'ZyniVerse' });
  } catch {
    /* User cancelled or no share sheet — nothing else to do. */
  }
}

export async function shareAnime(id: number, title?: string | null): Promise<void> {
  if (!Number.isFinite(id)) return;
  const name = title?.trim() ? title.trim() : 'An anime on ZyniVerse';
  const message = `${name} on ZyniVerse\n${nativeUrl(`anime/${id}`)}\n${SAFE_WEB_ORIGIN}/anime/${id}`;
  try {
    await Share.share({ message, title: name });
  } catch {
    /* User cancelled or no share sheet — nothing else to do. */
  }
}
