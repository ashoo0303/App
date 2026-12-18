import { deleteDoc, doc } from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import { db, storage } from './firebase';

// delete  krny khliay  profducts  ka funcion ye h hain 
export async function deleteProductImage(imageUrl) {
  if (!imageUrl || !imageUrl.includes('firebasestorage.googleapis.com')) return;
  try {
    const encoded = imageUrl.split('/o/')[1]?.split('?')[0];
    if (!encoded) return;
    await deleteObject(ref(storage, decodeURIComponent(encoded)));
  } catch (err) {
    console.warn('[delete] could not remove storage image:', err.message);
  }
}

export async function deleteProduct(product) {
  await deleteProductImage(product.imageUrl);
  await deleteDoc(doc(db, 'products', product.id));
}
