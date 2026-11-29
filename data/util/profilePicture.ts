import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File, Paths } from "expo-file-system";

// Square crop from the picker, then shrunk to this size so the saved file stays small
const AVATAR_SIZE = 512;

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.7,
};

/** Chooses a picture from the gallery. Returns the saved file's uri, or null if cancelled. */
export async function pickProfilePicture(
  previousUri?: string,
): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
  return result.canceled ? null : saveAvatar(result.assets[0].uri, previousUri);
}

/**
 * Takes a new picture with the camera. Returns the saved file's uri, or null if cancelled.
 * Throws if camera permission is refused, so the screen can say why nothing happened.
 */
export async function takeProfilePicture(
  previousUri?: string,
): Promise<string | null> {
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted) throw new Error("Camera permission was not granted");

  const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
  return result.canceled ? null : saveAvatar(result.assets[0].uri, previousUri);
}

/** Deletes a saved picture, for when the user goes back to the default avatar. */
export function deleteProfilePicture(uri?: string) {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // not worth failing over
  }
}

/** Resizes the cropped picture and keeps it in the app's documents, replacing the old one. */
async function saveAvatar(sourceUri: string, previousUri?: string): Promise<string> {
  const image = await ImageManipulator.manipulate(sourceUri)
    .resize({ width: AVATAR_SIZE, height: AVATAR_SIZE })
    .renderAsync();
  const resized = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });

  // A new name each time, so the URI changes and React Native doesn't reuse the cached image
  const dest = new File(Paths.document, `profile-${Date.now()}.jpg`);
  new File(resized.uri).copy(dest);

  // Clean up the old picture so files don't pile up
  deleteProfilePicture(previousUri);
  return dest.uri;
}
