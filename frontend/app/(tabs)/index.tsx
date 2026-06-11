import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
  ActivityIndicator,
  Platform,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { sitesApi, Site } from '../../src/api/sites';
import { useLanguage } from '../../src/contexts/LanguageContext';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const BAY_STATUS_COLORS: { [key: string]: string } = {
  'OK': '#22c55e',
  'Bon': '#3b82f6',
  'Inconnu': '#6b7280',
  'Mauvais état': '#f59e0b',
  'À refaire': '#ef4444',
};

export default function HomeScreen() {
  const router = useRouter();
  const { t, language, setLanguage } = useLanguage();
  const [sites, setSites] = useState<Site[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const fetchSites = async () => {
    try {
      const data = await sitesApi.getAll();
      setSites(data);
    } catch (error) {
      console.error('Error fetching sites:', error);
    } finally {
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSites();
    }, [])
  );

  const toggleLanguage = () => {
    setLanguage(language === 'fr' ? 'en' : 'fr');
  };

  const handleImportExcel = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
        ],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      const file = result.assets[0];
      
      Alert.alert(
        language === 'fr' ? 'Confirmer l\'import' : 'Confirm Import',
        language === 'fr' 
          ? `Voulez-vous importer le fichier "${file.name}" ?\n\nAttention: Cela remplacera toutes les données existantes.`
          : `Do you want to import the file "${file.name}"?\n\nWarning: This will replace all existing data.`,
        [
          { text: t('cancel'), style: 'cancel' },
          {
            text: language === 'fr' ? 'Importer' : 'Import',
            style: 'destructive',
            onPress: () => uploadFile(file),
          },
        ]
      );
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert(t('error'), 'Failed to pick document');
    }
  };

  const uploadFile = async (file: DocumentPicker.DocumentPickerAsset) => {
    setImporting(true);
    
    try {
      const formData = new FormData();
      
      const fileToUpload = {
        uri: file.uri,
        type: file.mimeType || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        name: file.name,
      } as any;
      
      formData.append('file', fileToUpload);

      const response = await fetch(`${API_URL}/api/import/excel`, {
        method: 'POST',
        body: formData,
        headers: {
          'Accept': 'application/json',
        },
      });

      const result = await response.json();

      if (result.success) {
        Alert.alert(
          t('success'),
          language === 'fr' 
            ? `Import réussi !\n${result.imported_count} sites importés.`
            : `Import successful!\n${result.imported_count} sites imported.`,
          [{ text: 'OK', onPress: fetchSites }]
        );
      } else {
        Alert.alert(
          t('error'),
          result.message || 'Import failed'
        );
      }
    } catch (error) {
      console.error('Upload error:', error);
      Alert.alert(
        t('error'),
        language === 'fr' 
          ? 'Erreur lors de l\'import du fichier'
          : 'Error importing file'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleExportExcel = async () => {
    if (sites.length === 0) {
      Alert.alert(
        t('error'),
        language === 'fr' 
          ? 'Aucun site à exporter'
          : 'No sites to export'
      );
      return;
    }

    setExporting(true);

    try {
      const exportUrl = `${API_URL}/api/export/excel`;
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = `sites_export_${timestamp}.xlsx`;

      if (Platform.OS === 'web') {
        // For web, just open the URL to trigger download
        if (typeof window !== 'undefined') {
          const link = document.createElement('a');
          link.href = exportUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } else {
          await Linking.openURL(exportUrl);
        }
        
        Alert.alert(
          t('success'),
          language === 'fr' 
            ? `Export réussi !\n${sites.length} sites exportés.`
            : `Export successful!\n${sites.length} sites exported.`
        );
      } else {
        // For mobile, download to local filesystem then share
        const fileUri = `${FileSystem.cacheDirectory}${filename}`;
        
        const downloadResult = await FileSystem.downloadAsync(exportUrl, fileUri);
        
        if (downloadResult.status === 200) {
          const isAvailable = await Sharing.isAvailableAsync();
          
          if (isAvailable) {
            await Sharing.shareAsync(downloadResult.uri, {
              mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              dialogTitle: language === 'fr' ? 'Partager l\'export' : 'Share Export',
              UTI: 'org.openxmlformats.spreadsheetml.sheet',
            });
          } else {
            Alert.alert(
              t('success'),
              language === 'fr' 
                ? `Fichier sauvegardé:\n${fileUri}`
                : `File saved:\n${fileUri}`
            );
          }
        } else {
          throw new Error(`Download failed with status ${downloadResult.status}`);
        }
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert(
        t('error'),
        language === 'fr' 
          ? 'Erreur lors de l\'export'
          : 'Error during export'
      );
    } finally {
      setExporting(false);
    }
  };

  // Calculate stats
  const totalSites = sites.length;
  const statusCounts = sites.reduce((acc, site) => {
    acc[site.etat_baie] = (acc[site.etat_baie] || 0) + 1;
    return acc;
  }, {} as { [key: string]: number });

  const visitedThisMonth = sites.filter(site => {
    if (!site.derniere_visite) return false;
    const visitDate = new Date(site.derniere_visite);
    const now = new Date();
    return visitDate.getMonth() === now.getMonth() && visitDate.getFullYear() === now.getFullYear();
  }).length;

  const neverVisited = sites.filter(site => !site.derniere_visite).length;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchSites();
            }}
            colors={['#8b5cf6']}
            tintColor="#8b5cf6"
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Ionicons name="map-outline" size={32} color="#8b5cf6" />
            <Text style={styles.title}>{t('appTitle')}</Text>
          </View>
          <TouchableOpacity onPress={toggleLanguage} style={styles.langButton}>
            <Text style={styles.langText}>{language.toUpperCase()}</Text>
          </TouchableOpacity>
        </View>

        {/* Welcome Message */}
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeTitle}>
            {language === 'fr' ? 'Bienvenue !' : 'Welcome!'}
          </Text>
          <Text style={styles.welcomeText}>
            {language === 'fr' 
              ? 'Gérez vos sites et suivez l\'état des baies informatiques de votre périmètre.'
              : 'Manage your sites and track the status of IT bays in your area.'}
          </Text>
        </View>

        {/* Import/Export Section */}
        <Text style={styles.sectionTitle}>
          {language === 'fr' ? 'Import / Export' : 'Import / Export'}
        </Text>
        <View style={styles.importExportContainer}>
          <TouchableOpacity 
            style={[styles.ieButton, styles.importButton, importing && styles.buttonDisabled]}
            onPress={handleImportExcel}
            disabled={importing || exporting}
          >
            {importing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="cloud-upload" size={22} color="#fff" />
                <Text style={styles.ieButtonText}>
                  {language === 'fr' ? 'Importer Excel' : 'Import Excel'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.ieButton, styles.exportButton, exporting && styles.buttonDisabled]}
            onPress={handleExportExcel}
            disabled={importing || exporting}
          >
            {exporting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="cloud-download" size={22} color="#fff" />
                <Text style={styles.ieButtonText}>
                  {language === 'fr' ? 'Exporter Excel' : 'Export Excel'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.importHint}>
          {language === 'fr' 
            ? `${totalSites} sites disponibles - Formats: .xlsx, .xls`
            : `${totalSites} sites available - Formats: .xlsx, .xls`}
        </Text>

        {/* Quick Stats */}
        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>
          {language === 'fr' ? 'Aperçu rapide' : 'Quick Overview'}
        </Text>
        <View style={styles.statsGrid}>
          <TouchableOpacity 
            style={styles.statCard}
            onPress={() => router.push('/(tabs)/sites')}
          >
            <Ionicons name="business" size={28} color="#8b5cf6" />
            <Text style={styles.statNumber}>{totalSites}</Text>
            <Text style={styles.statLabel}>
              {language === 'fr' ? 'Sites total' : 'Total Sites'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.statCard}
            onPress={() => router.push('/(tabs)/baies')}
          >
            <Ionicons name="server" size={28} color="#22c55e" />
            <Text style={styles.statNumber}>{statusCounts['OK'] || 0}</Text>
            <Text style={styles.statLabel}>
              {language === 'fr' ? 'Baies OK' : 'OK Bays'}
            </Text>
          </TouchableOpacity>

          <View style={styles.statCard}>
            <Ionicons name="calendar" size={28} color="#3b82f6" />
            <Text style={styles.statNumber}>{visitedThisMonth}</Text>
            <Text style={styles.statLabel}>
              {language === 'fr' ? 'Visités ce mois' : 'Visited this month'}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="alert-circle" size={28} color="#f59e0b" />
            <Text style={styles.statNumber}>{neverVisited}</Text>
            <Text style={styles.statLabel}>
              {language === 'fr' ? 'Jamais visités' : 'Never visited'}
            </Text>
          </View>
        </View>

        {/* Bay Status Summary */}
        <Text style={styles.sectionTitle}>
          {language === 'fr' ? 'État des baies' : 'Bay Status'}
        </Text>
        <View style={styles.statusSummary}>
          {Object.entries(BAY_STATUS_COLORS).map(([status, color]) => (
            <View key={status} style={styles.statusRow}>
              <View style={styles.statusInfo}>
                <View style={[styles.statusDot, { backgroundColor: color }]} />
                <Text style={styles.statusName}>{status}</Text>
              </View>
              <Text style={styles.statusCount}>{statusCounts[status] || 0}</Text>
            </View>
          ))}
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>
          {language === 'fr' ? 'Actions rapides' : 'Quick Actions'}
        </Text>
        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/site/add')}
          >
            <Ionicons name="add-circle" size={24} color="#fff" />
            <Text style={styles.actionText}>
              {language === 'fr' ? 'Ajouter un site' : 'Add Site'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, styles.actionButtonSecondary]}
            onPress={() => router.push('/(tabs)/sites')}
          >
            <Ionicons name="list" size={24} color="#8b5cf6" />
            <Text style={[styles.actionText, styles.actionTextSecondary]}>
              {language === 'fr' ? 'Voir tous les sites' : 'View All Sites'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {(importing || exporting) && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#8b5cf6" />
            <Text style={styles.loadingText}>
              {importing 
                ? (language === 'fr' ? 'Import en cours...' : 'Importing...')
                : (language === 'fr' ? 'Export en cours...' : 'Exporting...')}
            </Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  langButton: {
    backgroundColor: '#1f1f3a',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#8b5cf6',
  },
  langText: {
    color: '#8b5cf6',
    fontWeight: '600',
    fontSize: 14,
  },
  welcomeCard: {
    backgroundColor: '#1f1f3a',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#8b5cf6',
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  welcomeText: {
    fontSize: 15,
    color: '#9ca3af',
    lineHeight: 22,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  importExportContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  ieButton: {
    flex: 1,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  importButton: {
    backgroundColor: '#10b981',
  },
  exportButton: {
    backgroundColor: '#3b82f6',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  ieButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  importHint: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: '#1f1f3a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    width: '47%',
    borderWidth: 1,
    borderColor: '#2d2d4a',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
    textAlign: 'center',
  },
  statusSummary: {
    backgroundColor: '#1f1f3a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#2d2d4a',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#2d2d4a',
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusName: {
    color: '#fff',
    fontSize: 15,
  },
  statusCount: {
    color: '#8b5cf6',
    fontSize: 18,
    fontWeight: 'bold',
  },
  actionsContainer: {
    gap: 12,
  },
  actionButton: {
    backgroundColor: '#8b5cf6',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  actionButtonSecondary: {
    backgroundColor: '#1f1f3a',
    borderWidth: 1,
    borderColor: '#8b5cf6',
  },
  actionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionTextSecondary: {
    color: '#8b5cf6',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    backgroundColor: '#1f1f3a',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 16,
  },
});
