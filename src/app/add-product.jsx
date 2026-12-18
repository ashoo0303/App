import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { addDoc, collection, doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes, uploadString } from 'firebase/storage';
import { router, useLocalSearchParams } from 'expo-router';
import { db, storage } from '../lib/firebase';
import { deleteProduct } from '../lib/products';

export default function ProductFormScreen() {
  const { id } = useLocalSearchParams();
  const isEditing = Boolean(id);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [imageFileName, setImageFileName] = useState(null);
  const [imageMimeType, setImageMimeType] = useState(null);
  const [image, setImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadingDoc, setLoadingDoc] = useState(isEditing);
  const [error, setError] = useState(null);

  // product ka datta  jaisy  hi screeen  khulti hain  toh  dekhny kh laiy yeh code chlta hain
  useEffect(() => {
    if (!isEditing) return;

    getDoc(doc(db, 'products', id))
      .then((snap) => {
        if (!snap.exists()) {
          setError('Product not found.');
          return;
        }
        const data = snap.data();
        setName(data.name ?? '');
        setPrice(data.price != null ? String(data.price) : '');
        setCategory(data.category ?? '');
        setDescription(data.description ?? data.notes ?? '');
        setImage(data.image ?? null);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingDoc(false));
  }, [id, isEditing]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    console.log('[picker] result:', JSON.stringify({
      canceled: result.canceled,
      uri: result.assets?.[0]?.uri,
      fileName: result.assets?.[0]?.fileName,
      mimeType: result.assets?.[0]?.mimeType,
      hasBase64: Boolean(result.assets?.[0]?.base64),
      base64Length: result.assets?.[0]?.base64?.length,
    }, null, 2));
    if (!result.canceled && result.assets?.length > 0) {
      const asset = result.assets[0];
      setImageUri(asset.uri);
      setImageBase64(asset.base64 || null);
      setImageFileName(asset.fileName || null);
      setImageMimeType(asset.mimeType || null);
    }
  };

  const uploadImage = async () => {
    if (!imageUri) {
      console.log('[upload] skipped, no new image selected');
      return image;
    }

    console.log('[upload] imageUri:', imageUri, 'hasBase64:', Boolean(imageBase64));
    const mimeType = imageMimeType || 'image/jpeg';
    const ext =
      mimeType.split('/')[1]?.split('+')[0] ||
      imageFileName?.split('.').pop() ||
      'jpg';
    const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const storageRef = ref(storage, path);
    console.log('[upload] uploading to storage path:', path, 'mime:', mimeType);

    try {
      if (imageBase64) {
        console.log('[upload] using uploadString(base64), length:', imageBase64.length);
        const snap = await uploadString(storageRef, imageBase64, 'base64', {
          contentType: mimeType,
        });
        console.log('[upload] uploadString OK, size:', snap.metadata?.size);
      } else {
        console.log('[upload] no base64, falling back to fetch+blob');
        const response = await fetch(imageUri);
        const blob = await response.blob();
        console.log('[upload] blob:', blob.type, blob.size, 'bytes');
        const snap = await uploadBytes(storageRef, blob, { contentType: blob.type || mimeType });
        console.log('[upload] uploadBytes OK, size:', snap.metadata?.size);
      }
    } catch (uploadErr) {
      console.warn('[upload] storage upload failed (using inline image):', uploadErr.message);

      // React Native's Blob can't handle the ArrayBuffer the Firebase web SDK
      // produces, and browsers block uploads without bucket CORS. Fall back to
      // storing the image inline in Firestore so saving works on every platform.
      if (imageBase64) {
        console.warn(`[upload] storing image inline in Firestore (${Platform.OS})`);
        return `data:${mimeType};base64,${imageBase64}`;
      }
      throw uploadErr;
    }
    const url = await getDownloadURL(storageRef);
    console.log('[upload] downloadURL:', url);
    return url;
  };

  // save button pr click hota hain  th  ueh code chlta hain
  const handleSave = async () => {
    const parsedPrice = parseFloat(price);

    if (!name.trim()) {
      setError('Please enter a product name.');
      return;
    }
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Please enter a valid price.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      console.log('[save] starting save, isEditing:', isEditing, 'id:', id);
      const url = await uploadImage();
      console.log('[save] imageUrl resolved:', url);
      const payload = {
        name: name.trim(),
        price: parsedPrice,
        category: category.trim() || null,
        description: description.trim() || null,
        notes: description.trim() || null,
        image: url,
      };

      console.log('[save] writing to firestore...');
      if (isEditing) {
        await updateDoc(doc(db, 'products', id), payload);
      } else {
        await addDoc(collection(db, 'products'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      console.log('[save] firestore write OK');
      router.back();
    } catch (err) {
      console.error('[save] full error:', JSON.stringify({
        code: err?.code,
        message: err?.message,
        customData: err?.customData,
        name: err?.name,
      }, null, 2));
      const detail = err?.customData?.serverResponse || err?.message || 'Unknown error';
      setError(`Failed to save product: ${detail}`);
    } finally {
      setSaving(false);
    }
  };

  // delete button pr click hota hain  th  ueh code chlta haon 
  const confirmDelete = () => {
    const doDelete = async () => {
      try {
        await deleteProduct({ id, image });
        console.log('[delete] product deleted:', id);
        router.back();
      } catch (err) {
        if (Platform.OS === 'web') window.alert(`Error: ${err.message}`);
        else Alert.alert('Error', err.message);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete "${name}"? This cannot be undone.`)) doDelete();
      return;
    }
    Alert.alert('Delete product', `Delete "${name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: doDelete },
    ]);
  };

  if (loadingDoc) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const previewUri = imageUri || image;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Product Image</Text>
        <Pressable style={styles.imagePicker} onPress={pickImage}>
          {previewUri ? (
            <Image source={{ uri: previewUri }} style={styles.imagePreview} />
          ) : (
            <Text style={styles.imagePlaceholder}>Tap to select an image</Text>
          )}
        </Pressable>

        <Text style={styles.label}>Product Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Wireless Mouse"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Price ($) *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 19.99"
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Category</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Electronics"
          value={category}
          onChangeText={setCategory}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Optional description"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          style={[styles.button, saving && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              {isEditing ? 'Update Product' : 'Save Product'}
            </Text>
          )}
        </Pressable>

        {isEditing ? (
          <Pressable style={styles.deleteButton} onPress={confirmDelete}>
            <Text style={styles.deleteButtonText}>Delete Product</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
  },
  form: {
    padding: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 6,
    color: '#333',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  multiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  imagePicker: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    borderStyle: 'dashed',
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    color: '#888',
    fontSize: 14,
  },
  error: {
    color: '#c62828',
    marginTop: 16,
    fontSize: 14,
  },
  button: {
    backgroundColor: '#2e7d32',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  deleteButton: {
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#c62828',
  },
  deleteButtonText: {
    color: '#c62828',
    fontSize: 16,
    fontWeight: '700',
  },
});
