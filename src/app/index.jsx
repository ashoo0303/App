import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { router } from 'expo-router';
import { db } from '../lib/firebase';
import { deleteProduct } from '../lib/products';

export default function AdminScreen() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  // home  screeen  pr data show karvaany kh liay yeh  code hain 
  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setProducts(items);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  const stats = useMemo(() => {
    const totalValue = products.reduce((sum, p) => sum + (p.price || 0), 0);
    const categories = new Set(products.map((p) => p.category).filter(Boolean));
    return {
      count: products.length,
      totalValue,
      categories: categories.size,
    };
  }, [products]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return products;
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(term) ||
        p.category?.toLowerCase().includes(term)
    );
  }, [products, search]);

  // delete  button pr click hota hain  th  ueh code chlta haon 
  const confirmDelete = (item) => {
    const doDelete = async () => {
      try {
        await deleteProduct(item);
      } catch (err) {
        if (Platform.OS === 'web') window.alert(`Error: ${err.message}`);
        else Alert.alert('Error', err.message);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Delete "${item.name}"? This cannot be undone.`)) doDelete();
      return;
    }
    Alert.alert('Delete product', `Delete "${item.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: doDelete },
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Pressable
        style={styles.cardMain}
        onPress={() => router.push({ pathname: '/add-product', params: { id: item.id } })}
      >
      {item.image || item.imageUrl ? (
        <Image source={{ uri: item.image || item.imageUrl }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text style={styles.imagePlaceholderText}>No image</Text>
        </View>
      )}
      <View style={styles.cardBody}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.price}>${(item.price || 0).toFixed(2)}</Text>
        {item.category ? (
          <Text style={styles.category}>{item.category}</Text>
        ) : null}
        <Text style={styles.editHint}>Tap to edit</Text>
      </View>
      </Pressable>
      <Pressable style={styles.deleteBtn} onPress={() => confirmDelete(item)}>
        <Text style={styles.deleteBtnText}>✕</Text>
      </Pressable>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.count}</Text>
          <Text style={styles.statLabel}>Products</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>${stats.totalValue.toFixed(0)}</Text>
          <Text style={styles.statLabel}>Inventory Value</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.categories}</Text>
          <Text style={styles.statLabel}>Categories</Text>
        </View>
      </View>

      <TextInput
        style={styles.search}
        placeholder="Search products or categories..."
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={() =>
          error ? null : (
            <Text style={styles.empty}>
              {search ? 'No products match your search.' : 'No products yet. Tap + to add one.'}
            </Text>
          )
        }
      />
      <Pressable
        style={styles.fab}
        onPress={() => router.push('/add-product')}
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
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
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    paddingBottom: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#2e7d32',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  search: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  list: {
    padding: 16,
    paddingBottom: 96,
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  image: {
    width: 96,
    height: 96,
  },
  imagePlaceholder: {
    backgroundColor: '#ececec',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    color: '#999',
    fontSize: 12,
  },
  cardMain: {
    flex: 1,
    flexDirection: 'row',
  },
  cardBody: {
    flex: 1,
    padding: 12,
    justifyContent: 'center',
  },
  deleteBtn: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  deleteBtnText: {
    color: '#c62828',
    fontSize: 18,
    fontWeight: '700',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#222',
  },
  price: {
    fontSize: 16,
    color: '#2e7d32',
    fontWeight: '700',
    marginTop: 4,
  },
  category: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  editHint: {
    fontSize: 12,
    color: '#2e7d32',
    marginTop: 6,
  },
  empty: {
    textAlign: 'center',
    color: '#888',
    marginTop: 40,
    fontSize: 15,
  },
  error: {
    color: '#c62828',
    padding: 16,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2e7d32',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  fabText: {
    color: '#fff',
    fontSize: 30,
    lineHeight: 34,
  },
});
