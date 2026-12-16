// Private Firebase Storage uploads for signed-in profile photos and project images.
import { firebaseEnabled, getFirebase } from './firebase'

const MAX_BYTES = 5 * 1024 * 1024

export async function uploadImage(file, objectPath) {
  if (!file || !file.type?.startsWith('image/')) throw new Error('Choose an image file.')
  if (file.size > MAX_BYTES) throw new Error('Image must be 5 MB or smaller.')
  if (!firebaseEnabled) throw new Error('Image uploads are not available until Lakshya AI storage is configured.')

  const { fb, storageSdk } = await getFirebase()
  const storageRef = storageSdk.ref(fb.storage, objectPath)
  await storageSdk.uploadBytes(storageRef, file, { contentType: file.type })
  return storageSdk.getDownloadURL(storageRef)
}
