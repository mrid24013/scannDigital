import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { loadCategories, loadDocuments } from '../../api/api';
import { useTheme } from '../../theme/ThemeContext';

export default function CategoriesScreen({ token, navigation }) {
  const [documents, setDocuments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { theme } = useTheme();

  // Refresca la pestania actual
  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [token])
  );

  const fetchData = async (isRefresh = false) => {
    if (!token) return;
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const [docsList, catsList] = await Promise.all([
        loadDocuments(token),
        loadCategories(token),
      ]);
      setDocuments(docsList);
      setCategories(catsList);
    } catch (error) {
      Alert.alert('Error', error.message || 'No se pudieron cargar las categorias.');
    }
    setLoading(false);
    setRefreshing(false);
  };

  const sections = useMemo(() => {
    const grouped = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      color: '#60a5fa',
      docs: documents.filter(
        (doc) => (doc.category_detail?.id ?? doc.category) === cat.id
      ),
    }));

    return grouped;
  }, [categories, documents]);

  const openFullScreen = (item) => {
    navigation.navigate('PdfViewer', {
      screen: 'Categorias',
      mode: 'view',
      id: item.id,
      title: item.title,
      category_detail: item.category_detail,
    });
  };

  const openCategoryGrid = (section) => {
    navigation.navigate('ExtendedList', {
      type: 'category_docs',
      categoryId: section.id,
      categoryName: section.name,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {loading && sections.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.text}>Cargando...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetchData(true)} />
          }
        >
          {sections.length === 0 ? (
            <View style={styles.center}>
              <Text style={styles.emptyText}>No hay informacion disponibles.</Text>
            </View>
          ) : (
            sections.map((section) => (
              <View key={String(section.id)} style={styles.sectionBlock}>
                <Pressable
                  style={styles.sectionHeader}
                  onPress={() => openCategoryGrid(section)}
                >
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    {section.name}
                  </Text>
                  <View style={styles.chevronCircle}>
                    <Ionicons name="chevron-forward" size={14} color="#334155" />
                  </View>
                </Pressable>

                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={section.docs}
                  keyExtractor={(item) => String(item.id)}
                  contentContainerStyle={styles.gridContent}
                  renderItem={({ item }) => (
                    <View style={styles.docCard}>
                      <View style={styles.docSheet}>
                          <View style={styles.docLine} />
                          <View style={styles.docLine} />
                          <View style={styles.docLine} />
                          <View style={styles.docLine} />
                          <View style={styles.docLine} />
                          <View style={styles.docLine} />
                        </View>
                      <Text
                        style={[styles.titleLabel, { color: theme.text }]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>

                      <Pressable
                        style={styles.openButton}
                        onPress={() => openFullScreen(item)}
                      >
                        <Text style={styles.openButtonText}>Abrir</Text>
                      </Pressable>
                    </View>
                  )}
                  ListEmptyComponent={
                    <Text>
                      Sin documentos.
                    </Text>
                  }
                />
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  scrollContent: { paddingTop: 18, paddingBottom: 100 },
  sectionBlock: { marginBottom: 28 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 14,
    gap: 8,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  chevronCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docCard: { width: 135 },
  docSheet: {
    width: '100%',
    aspectRatio: 0.78,
    backgroundColor: '#ffffff',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 8,
    justifyContent: 'space-between',
    elevation: 2,
  },
  docLine: { height: 2.5, backgroundColor: '#cbd5e1', borderRadius: 1, width: '100%' },
  titleLabel: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  openButton: {
    backgroundColor: '#000000',
    borderRadius: 20,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
},
  openButtonText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  emptyText: { color: '#94a3b8', fontSize: 15, textAlign: 'center' },
  gridContent: { paddingHorizontal: 12, paddingTop: 14, paddingBottom: 20 },
});