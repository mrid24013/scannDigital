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
  createCategory,
  deleteCategory,
  deleteDocument,
  loadCategories,
  loadDocuments,
  updateCategory,
  updateDocument,
} from '../../api/api';
import { useTheme } from '../../theme/ThemeContext';

export default function EditScreen({ token, navigation }) {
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
  const [createCatModal, setCreateCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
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
      Alert.alert('Error', error.message || 'No se pudieron cargar los datos.');
    }
    setLoading(false);
    setRefreshing(false);
  };

  // Editor de documentos
  const openDocEditor = (doc) => {
    setEditingDoc(doc);
    setDocTitle(doc.title || '');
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
    Alert.alert(
      'Eliminar documento',
      `Eliminar el documento "${editingDoc.title}"`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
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
      ]
    );
  };

  // Editor de categorias
  const handleCreateCat = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed || busy) return;

    setBusy(true);
    try {
      await createCategory(token, { name: trimmed });
      setNewCatName('');
      setCreateCatModal(false);
      await fetchData(true);
    } catch (error) {
      Alert.alert('Error', error.message || 'No se pudo crear la categoria.');
    }
    setBusy(false);
  };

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
    Alert.alert(
      'Eliminar categoria',
      `Eliminar la categoria "${editingCat.name}"`,
      [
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
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {loading && documents.length === 0 && categories.length === 0 ? (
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
          <Pressable
            style={styles.sectionHeader}
            onPress={() => navigation.navigate('ExtendedList', { type: 'docs' })}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Documentos</Text>
            <View style={styles.chevronCircle}>
              <Ionicons name="chevron-forward" size={14} color="#334155" />
            </View>
          </Pressable>

          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={documents}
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

                <Text style={[styles.titleLabel, { color: theme.text }]} numberOfLines={1}>
                  {item.title}
                </Text>

                <Pressable
                  style={styles.openButton}
                  onPress={() => openDocEditor(item)}
                >
                  <Text style={styles.openButtonText}>Editar</Text>
                </Pressable>
              </View>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No hay documentos creados.</Text>
            }
          />

          <View style={[styles.sectionHeaderRow, { marginTop: 34 }]}>
            <Pressable
              style={styles.sectionHeaderInline}
              onPress={() => navigation.navigate('ExtendedList', { type: 'categories' })}
            >
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Categorias</Text>
              <View style={styles.chevronCircle}>
                <Ionicons name="chevron-forward" size={14} color="#334155" />
              </View>
            </Pressable>

            <Pressable
              style={styles.addCatButton}
              onPress={() => {
                setNewCatName('');
                setCreateCatModal(true);
              }}
            >
              <Ionicons name="add" size={16} color="#ffffff" />
            </Pressable>
          </View>

          <View style={styles.categoriesGrid}>
            {categories.map((cat) => (
              <View key={cat.id} style={styles.categoryItem}>
                <View style={styles.catBox}>
                  <Text style={[styles.catBoxName, { color: theme.text }]} numberOfLines={1}>
                    {cat.name}
                  </Text>
                </View>
                <Pressable
                  style={styles.openButton}
                  onPress={() => openCatEditor(cat)}
                >
                  <Text style={styles.openButtonText}>Editar</Text>
                </Pressable>
              </View>
            ))}
            {categories.length === 0 && (
              <Text style={styles.emptyText}>No hay categorias registradas.</Text>
            )}
          </View>
        </ScrollView>
      )}

      <Modal
        visible={createCatModal}
        transparent
        onRequestClose={() => !busy && setCreateCatModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Nueva categoria</Text>
              <Pressable onPress={() => setCreateCatModal(false)} disabled={busy}>
                <Ionicons name="close" size={22} color="#64748b" />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>Nombre</Text>
            <TextInput
              style={styles.input}
              value={newCatName}
              onChangeText={setNewCatName}
              placeholder="Tareas, Recibos..."
              autoFocus
            />

            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setCreateCatModal(false)}
                disabled={busy}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </Pressable>

              <Pressable
                style={[styles.saveBtn, (!newCatName.trim() || busy)]}
                onPress={handleCreateCat}
                disabled={!newCatName.trim() || busy}
              >
                {!busy ? (
                  <Text style={styles.saveBtnText}>Crear</Text>
                ) : (null)}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(editingDoc) || Boolean(editingCat)} transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>{editingDoc ? 'Editar documento' : 'Editar categoria'}</Text>
              <Pressable onPress={() => editingDoc ? setEditingDoc(null) : setEditingCat(null)} disabled={busy}>
                <Ionicons name="close" size={22} color="#64748b" />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>{editingDoc ? 'Titulo' : 'Nombre'}</Text>
            <TextInput
              style={styles.input}
              value={editingDoc ? docTitle : catName}
              onChangeText={editingDoc ? setDocTitle : setCatName}
              placeholder="Tarea..."
            />

            {editingDoc ? (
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
              <Pressable style={styles.deleteBtn} onPress={editingDoc ? handleDeleteDoc : handleDeleteCat} disabled={busy}>
                <Text style={styles.deleteBtnText}>Borrar</Text>
              </Pressable>

              <Pressable
                style={[styles.saveBtn, ((editingDoc ? !docTitle.trim() : !catName.trim()) || busy)]}
                onPress={editingDoc ? handleSaveDoc : handleSaveCat}
                disabled={(editingDoc ? !docTitle.trim() : !catName.trim()) || busy}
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
  scrollContent: { paddingTop: 18, paddingBottom: 100 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 14,
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  sectionHeaderInline: {
    flexDirection: 'row',
    alignItems: 'center',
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
  addCatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000000',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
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
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  categoryItem: { width: '30.5%', marginBottom: 10 },
  emptyText: { color: '#94a3b8', fontSize: 14 },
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
  cancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  cancelBtnText: { color: '#334155', fontWeight: '600', fontSize: 14 },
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
  gridContent: { paddingHorizontal: 12, paddingTop: 14, paddingBottom: 20 },
});