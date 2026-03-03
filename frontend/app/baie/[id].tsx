import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { sitesApi, Site } from '../../src/api/sites';
import { useLanguage } from '../../src/contexts/LanguageContext';

const BAY_STATUS_OPTIONS = ['OK', 'Bon', 'Inconnu', 'Mauvais état', 'À refaire'];

const BAY_STATUS_COLORS: { [key: string]: string } = {
  'OK': '#22c55e',
  'Bon': '#3b82f6',
  'Inconnu': '#6b7280',
  'Mauvais état': '#f59e0b',
  'À refaire': '#ef4444',
};

const BAY_STATUS_ICONS: { [key: string]: string } = {
  'OK': 'checkmark-circle',
  'Bon': 'thumbs-up',
  'Inconnu': 'help-circle',
  'Mauvais état': 'warning',
  'À refaire': 'alert-circle',
};

export default function BayStatusScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, language } = useLanguage();
  const [site, setSite] = useState<Site | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const fetchSite = async () => {
    if (!id) return;
    try {
      const data = await sitesApi.getById(id);
      setSite(data);
    } catch (error) {
      console.error('Error fetching site:', error);
      Alert.alert(t('error'), 'Failed to load site');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSite();
    }, [id])
  );

  const handleStatusChange = async (newStatus: string) => {
    if (!site || site.etat_baie === newStatus) return;

    setUpdating(true);
    try {
      const updated = await sitesApi.update(site.id, { etat_baie: newStatus });
      setSite(updated);
      Alert.alert(
        t('success'),
        language === 'fr' 
          ? `État de la baie mis à jour: ${newStatus}`
          : `Bay status updated: ${newStatus}`
      );
    } catch (error) {
      console.error('Error updating status:', error);
      Alert.alert(t('error'), 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleMarkVisited = async () => {
    if (!site) return;
    setUpdating(true);
    try {
      const updated = await sitesApi.markVisited(site.id);
      setSite(updated);
      Alert.alert(t('success'), t('siteUpdated'));
    } catch (error) {
      console.error('Error marking site as visited:', error);
      Alert.alert(t('error'), 'Failed to mark site as visited');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8b5cf6" />
          <Text style={styles.loadingText}>{t('loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!site) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
          <Text style={styles.errorText}>Site not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Site Info Header */}
        <View style={styles.header}>
          <Text style={styles.enseigne}>{site.enseigne}</Text>
          <View style={styles.codeRow}>
            <Ionicons name="business-outline" size={16} color="#8b5cf6" />
            <Text style={styles.code}>{site.code_etablissement}</Text>
          </View>
          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={14} color="#6b7280" />
            <Text style={styles.addressText}>
              {site.adresse}{site.ville ? `, ${site.ville}` : ''}
            </Text>
          </View>
        </View>

        {/* Current Status */}
        <View style={styles.currentStatusSection}>
          <Text style={styles.sectionTitle}>
            {language === 'fr' ? 'État actuel de la baie' : 'Current Bay Status'}
          </Text>
          <View style={[
            styles.currentStatusCard,
            { borderColor: BAY_STATUS_COLORS[site.etat_baie] }
          ]}>
            <View style={[
              styles.currentStatusIcon,
              { backgroundColor: BAY_STATUS_COLORS[site.etat_baie] }
            ]}>
              <Ionicons 
                name={BAY_STATUS_ICONS[site.etat_baie] as any || 'help-circle'} 
                size={40} 
                color="#fff" 
              />
            </View>
            <Text style={[
              styles.currentStatusText,
              { color: BAY_STATUS_COLORS[site.etat_baie] }
            ]}>
              {site.etat_baie}
            </Text>
          </View>
        </View>

        {/* Change Status */}
        <View style={styles.changeStatusSection}>
          <Text style={styles.sectionTitle}>
            {language === 'fr' ? 'Changer l\'état' : 'Change Status'}
          </Text>
          <View style={styles.statusGrid}>
            {BAY_STATUS_OPTIONS.map((status) => {
              const isSelected = site.etat_baie === status;
              return (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.statusOption,
                    isSelected && styles.statusOptionSelected,
                    isSelected && { borderColor: BAY_STATUS_COLORS[status] },
                  ]}
                  onPress={() => handleStatusChange(status)}
                  disabled={updating || isSelected}
                >
                  <View style={[
                    styles.statusOptionIcon,
                    { backgroundColor: isSelected ? BAY_STATUS_COLORS[status] : '#2d2d4a' }
                  ]}>
                    <Ionicons 
                      name={BAY_STATUS_ICONS[status] as any} 
                      size={24} 
                      color={isSelected ? '#fff' : BAY_STATUS_COLORS[status]} 
                    />
                  </View>
                  <Text style={[
                    styles.statusOptionText,
                    isSelected && { color: BAY_STATUS_COLORS[status], fontWeight: 'bold' }
                  ]}>
                    {status}
                  </Text>
                  {isSelected && (
                    <Ionicons name="checkmark" size={20} color={BAY_STATUS_COLORS[status]} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Visit Info */}
        <View style={styles.visitSection}>
          <Text style={styles.sectionTitle}>{t('lastVisit')}</Text>
          <View style={styles.visitCard}>
            <Ionicons name="calendar" size={24} color="#8b5cf6" />
            <Text style={styles.visitDate}>
              {site.derniere_visite
                ? new Date(site.derniere_visite).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : t('neverVisited')}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.markVisitedButton}
            onPress={handleMarkVisited}
            disabled={updating}
          >
            <Ionicons name="checkmark-circle" size={20} color="#fff" />
            <Text style={styles.markVisitedText}>{t('markVisited')}</Text>
          </TouchableOpacity>
        </View>

        {/* Notes */}
        {site.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.sectionTitle}>{t('notes')}</Text>
            <View style={styles.notesCard}>
              <Text style={styles.notesText}>{site.notes}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer Action */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.viewSiteButton}
          onPress={() => router.push(`/site/${site.id}`)}
        >
          <Ionicons name="eye-outline" size={20} color="#8b5cf6" />
          <Text style={styles.viewSiteText}>
            {language === 'fr' ? 'Voir tous les détails du site' : 'View full site details'}
          </Text>
        </TouchableOpacity>
      </View>

      {updating && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#8b5cf6" />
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#9ca3af',
    marginTop: 12,
    fontSize: 16,
  },
  errorText: {
    color: '#ef4444',
    marginTop: 12,
    fontSize: 16,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#2d2d4a',
    alignItems: 'center',
  },
  enseigne: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  code: {
    color: '#8b5cf6',
    fontSize: 14,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addressText: {
    color: '#6b7280',
    fontSize: 13,
  },
  currentStatusSection: {
    padding: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  currentStatusCard: {
    backgroundColor: '#1f1f3a',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
  },
  currentStatusIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  currentStatusText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  changeStatusSection: {
    padding: 20,
    paddingTop: 0,
  },
  statusGrid: {
    gap: 10,
  },
  statusOption: {
    backgroundColor: '#1f1f3a',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#2d2d4a',
  },
  statusOptionSelected: {
    backgroundColor: '#2d2d4a',
  },
  statusOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  statusOptionText: {
    color: '#9ca3af',
    fontSize: 16,
    flex: 1,
  },
  visitSection: {
    padding: 20,
    paddingTop: 0,
  },
  visitCard: {
    backgroundColor: '#1f1f3a',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  visitDate: {
    color: '#fff',
    fontSize: 15,
    flex: 1,
  },
  markVisitedButton: {
    backgroundColor: '#8b5cf6',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  markVisitedText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  notesSection: {
    padding: 20,
    paddingTop: 0,
  },
  notesCard: {
    backgroundColor: '#1f1f3a',
    borderRadius: 12,
    padding: 16,
  },
  notesText: {
    color: '#d1d5db',
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: '#0f0f1a',
    borderTopWidth: 1,
    borderTopColor: '#2d2d4a',
  },
  viewSiteButton: {
    backgroundColor: '#1f1f3a',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#8b5cf6',
  },
  viewSiteText: {
    color: '#8b5cf6',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
