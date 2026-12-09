import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  deleteCategory,
  deleteDocument,
  loadCategories,
  loadDocuments,
  updateCategory,
  updateDocument,
} from '../../api/api';
import { useTheme } from '../../theme/ThemeContext';

export default function ExtendedListScreen({ route, navigation, token }) {
  const { type = 'docs', categoryId = null, categoryName = '' } = route.params || {};
  const isCategoryView = type === 'category_docs';
  const isDocsList = type === 'docs' || isCategoryView;
  const { theme } = useTheme();

  const [documents, setDocuments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState(null);
  const [editingCat, setEditingCat] = useState(null);
  const [catName, setCatName] = useState('');

  // Refresca la pestania actual
  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [token, type, categoryId])
  );

  const fetchData = async (isRefresh = false) => {
    if (!token) return;
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      if (isCategoryView) {
        const docsList = await loadDocuments(token, {
          category: categoryId,
        });
        const filtered =
          categoryId === null
            ? docsList.filter((d) => !d.category && !d.category_detail)
            : docsList;
        setDocuments(filtered);
      } else {
        const [docsList, catsList] = await Promise.all([
          loadDocuments(token),
          loadCategories(token),
        ]);
        setDocuments(docsList);
        setCategories(catsList);
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'No se pudieron cargar los datos.');
    }
    setLoading(false);
    setRefreshing(false);
  };

  // Editor de documentos
  const openDocEditor = (doc) => {
    setEditingDoc(doc);
    setDocTitle(doc.title);
    setDocCategory(doc.category_detail?.id ?? doc.category ?? null);
  };

  const handleSaveDoc = async () => {
    const trimmed = docTitle.trim();
    if (!trimmed || !editingDoc) return;
    setBusy(true);
    try {
      await updateDocument(token, editingDoc.id, {
        title: trimmed,
        category: docCategory,
      });
      setEditingDoc(null);
      await fetchData(true);
    } catch (error) {
      Alert.alert('Error', error.message || 'No se pudo actualizar el documento.');
    }
    setBusy(false);
  };

  const handleDeleteDoc = () => {
    if (!editingDoc) return;
    Alert.alert('Eliminar documento', `Eliminar el documento "${editingDoc.title}"`, [
      { text: 'Cancelar' },
      {
        text: 'Eliminar',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteDocument(token, editingDoc.id);
            setEditingDoc(null);
            await fetchData(true);
          } catch (error) {
            Alert.alert('Error', error.message || 'No se pudo eliminar el documento.');
          }
          setBusy(false);
        },
      },
    ]);
  };

  // Editor Categorias
  const openCatEditor = (cat) => {
    setEditingCat(cat);
    setCatName(cat.name || '');
  };

  const handleSaveCat = async () => {
    const trimmed = catName.trim();
    if (!trimmed || !editingCat) return;
    setBusy(true);
    try {
      await updateCategory(token, editingCat.id, { name: trimmed });
      setEditingCat(null);
      await fetchData(true);
    } catch (error) {
      Alert.alert('Error', error.message || 'No se pudo actualizar la categoria.');
    }
    setBusy(false);
  };

  const handleDeleteCat = () => {
    if (!editingCat) return;
    Alert.alert('Eliminar categoria', `Eliminar la categoria "${editingCat.name}"`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteCategory(token, editingCat.id);
            setEditingCat(null);
            await fetchData(true);
          } catch (error) {
            Alert.alert('Error', error.message || 'No se pudo eliminar la categoría.');
          }
          setBusy(false);
        },
      },
    ]);
  };

  const headerTitle = isCategoryView ? categoryName : isDocsList ? 'Documentos' : 'Categorias';

  const openFullScreen = (item) => {
    navigation.navigate('PdfViewer', {
      screen: 'Categorias',
      mode: 'view',
      id: item.id,
      title: item.title,
      category_detail: item.category_detail,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{headerTitle}</Text>
      </View>

      {loading && (isDocsList ? documents.length === 0 : categories.length === 0) ? (
        <View style={styles.center}>
          <Text style={styles.text}>Cargando...</Text>
        </View>
      ) : (
        <FlatList
          data={isDocsList ? documents : categories}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={styles.columnWrapper}
          numColumns={3}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetchData(true)} />
          }
          renderItem={({ item }) =>
            isDocsList ? (
              <View style={styles.gridItem}>
                {!isCategoryView && (
                  <Text
                    style={styles.categoryLabel}
                    numberOfLines={1}
                  >
                    {item.category_detail?.name}
                  </Text>
                )}

                <View style={styles.docSheet}>
                  <View style={styles.docLine} />
                  <View style={styles.docLine} />
                  <View style={styles.docLine} />
                  <View style={styles.docLine} />
                  <View style={styles.docLine} />
                  <View style={styles.docLine} />
                </View>
                
                <Text style={[styles.titleLabel, { color: theme.text }]} numberOfLines={1}>
                  {item.title}
                </Text>

                <Pressable
                  style={styles.openButton}
                  onPress={() => (isCategoryView ? openFullScreen(item) : openDocEditor(item))}
                >
                  <Text style={styles.openButtonText}>{isCategoryView ? 'Abrir' : 'Editar'}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.gridItem}>
                <View style={styles.catBox}>
                  <Text style={[styles.catBoxName, { color: theme.text }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                </View>

                <Pressable
                  style={styles.openButton}
                  onPress={() => openCatEditor(item)}
                >
                  <Text style={styles.openButtonText}>Editar</Text>
                </Pressable>
              </View>
            )
          }
          ListEmptyComponent={
            <View>
              <Text>
                  {isDocsList ? 'No hay documentos escaneados.': 'No hay categorias registradas.'}
              </Text>
            </View>
          }
        />
      )}

      <Modal visible={Boolean(editingDoc) || Boolean(editingCat)} transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{isDocsList ? 'Editar documento' : 'Editar categoria'}</Text>
              <Pressable onPress={() => isDocsList ? setEditingDoc(null) : setEditingCat(null)} disabled={busy}>
                <Ionicons name="close" size={22} color="#64748b" />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>{isDocsList ? 'Titulo' : 'Nombre'}</Text>
            <TextInput
              style={styles.input}
              value={isDocsList ? docTitle : catName}
              onChangeText={isDocsList ? setDocTitle : setCatName}
              placeholder="Tarea..."
            />

            {isDocsList ? (
              <View>
                <Text style={styles.fieldLabel}>Categoria</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsRow}
                >
                  {categories.map((cat) => {
                    const selected = docCategory === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        style={[styles.chip, selected && styles.chipSelected]}
                        onPress={() => setDocCategory(cat.id)}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                          {cat.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : (null)}

            <View style={styles.modalActions}>
              <Pressable style={styles.deleteBtn} onPress={isDocsList ? handleDeleteDoc : handleDeleteCat} disabled={busy}>
                <Text style={styles.deleteBtnText}>Borrar</Text>
              </Pressable>

              <Pressable
                style={[styles.saveBtn, ((isDocsList ? !docTitle.trim() : !catName.trim()) || busy)]}
                onPress={isDocsList ? handleSaveDoc : handleSaveCat}
                disabled={(isDocsList ? !docTitle.trim() : !catName.trim()) || busy}
              >
                {!busy ? (
                  <Text style={styles.saveBtnText}>Guardar</Text>
                ) : (null)}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    gap: 10,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  gridContent: { paddingHorizontal: 12, paddingTop: 14, paddingBottom: 20 },
  columnWrapper: { justifyContent: 'flex-start', gap: 12, marginBottom: 22 },
  gridItem: { width: '31%' },
  docSheet: {
    width: '100%',
    aspectRatio: 0.78,
    backgroundColor: '#ffffff',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 7,
    justifyContent: 'space-between',
    elevation: 2,
  },
  docLine: { height: 2.5, backgroundColor: '#cbd5e1', borderRadius: 1, width: '100%' },
  titleLabel: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  catBox: {
    width: '100%',
    aspectRatio: 1.1,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    gap: 6,
    marginBottom: 8,
  },
  catBoxName: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  openButton: {
    backgroundColor: '#000000',
    borderRadius: 20,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
},
  openButtonText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 20,
    gap: 12,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#0f172a' },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#475569' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0f172a',
  },
  chipsRow: { gap: 8, paddingVertical: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  chipSelected: { backgroundColor: '#000000', borderColor: '#000000' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  chipTextSelected: { color: '#ffffff' },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 8,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#dc2626',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  deleteBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  saveBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
    borderRadius: 8,
    paddingVertical: 10,
  },
  saveBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  text: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
});