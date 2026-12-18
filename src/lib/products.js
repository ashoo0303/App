import { deleteDoc, doc } from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import { db, storage } from './firebase';

// delete  krny khliay  profducts  ka funcion ye h hain
export async function deleteProductImage(image) {
  if (!image || !image.includes('firebasestorage.googleapis.com')) return;
  try {
    const encoded = image.split('/o/')[1]?.split('?')[0];
    if (!encoded) return;
    await deleteObject(ref(storage, decodeURIComponent(encoded)));
  } catch (err) {
    console.warn('[delete] could not remove storage image:', err.message);
  }
}

export async function deleteProduct(product) {
  await deleteProductImage(product.image);
  await deleteDoc(doc(db, 'products', product.id));
}
