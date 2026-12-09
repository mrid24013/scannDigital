import { useFocusEffect } from '@react-navigation/native';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { fetchProtectedPdfData, loadDocuments } from '../../api/api';
import { useTheme } from '../../theme/ThemeContext';

export default function ShareScreen({ token }) {
  const { theme } = useTheme();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [exportingAction, setExportingAction] = useState(null);

  // Refresca la pestania actual
  useFocusEffect(
    useCallback(() => {
      getDocs();
    }, [token])
  );

  const getDocs = async (isRefresh = false) => {
    if (!token) return;
    isRefresh ? setRefreshing(true) : setLoading(true);
    setErrorMessage('');

    try {
      const list = await loadDocuments(token);
      setDocuments(list);
    } catch (error) {
      setErrorMessage(
        error.message === 'Error del servidor'
          ? 'Error del servidor'
          : 'No se pudo conectar. Intenta de nuevo.'
      );
    }
    setLoading(false);
    setRefreshing(false);
  };

  const handleSharePdf = async (item) => {
    if (exportingAction) return;
    setExportingAction('share');

    try {
      const fileName = item.title.replace(" ", "");
      const { localUri } = await fetchProtectedPdfData(token, item.id, fileName);

      if (!(await isAvailableAsync())) {
        throw new Error('Compartir no disponible en este dispositivo.');
      }

      await shareAsync(localUri, {
        mimeType: 'application/pdf',
        dialogTitle: `Compartir ${fileName}`,
      });
    } catch (error) {
      Alert.alert('Error al compartir', error.message || 'No se pudo compartir el PDF.');
    }

    setExportingAction(null);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {loading && documents.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.text}>Cargando...</Text>
        </View>
      ) : errorMessage ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : (
        <FlatList
          data={documents}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.gridContent}
          columnWrapperStyle={styles.columnWrapper}
          numColumns={3}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => getDocs(true)} />
          }
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <Text
                numberOfLines={1}
              >
                {item.category_detail?.name}
              </Text>
            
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
                style={styles.exportButton}
                onPress={() => handleSharePdf(item)}
              >
                <Text style={styles.exportButtonText}>Exportar</Text>
              </Pressable>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={[styles.text, { color: theme.text }]}>
                No hay documentos para exportar.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  gridItem: { width: '31%' },
  gridContent: { paddingHorizontal: 12, paddingTop: 14, paddingBottom: 20 },
  columnWrapper: { justifyContent: 'flex-start', gap: 12, marginBottom: 22 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  text: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  errorText: { fontSize: 15, color: '#dc2626', textAlign: 'center' },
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
  exportButton: {
    backgroundColor: '#000000',
    borderRadius: 20,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  exportButtonText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
});