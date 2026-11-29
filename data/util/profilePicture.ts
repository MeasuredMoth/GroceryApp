import * as ImagePicker from "expo-image-picker";
import { File, Paths } from "expo-file-system";

export async function pickProfilePicture(
  previousUri?: string,
): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  if (result.canceled) return null;

  // A new name each time, so the URI changes and React Native doesn't reuse the cached image
  const dest = new File(Paths.document, `profile-${Date.now()}.jpg`);
  new File(result.assets[0].uri).copy(dest);

  // Clean up the old picture so files don't pile up
  if (previousUri) {
    try {
      const old = new File(previousUri);
      if (old.exists) old.delete();
    } catch {
      // not worth failing over
    }
  }
  return dest.uri;
}
