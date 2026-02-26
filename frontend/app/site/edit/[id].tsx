import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { sitesApi, Site, SiteUpdate } from '../../../src/api/sites';
import { useLanguage } from '../../../src/contexts/LanguageContext';

const BAY_STATUS_OPTIONS = ['OK', 'Bon', 'Inconnu', 'Mauvais état', 'À refaire'];

export default function EditSiteScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<SiteUpdate>({
    code_etablissement: '',
    enseigne: '',
    adresse: '',
    ville: '',
    code_postal: '',
    pays: 'France',
    etat_baie: 'Inconnu',
    code_correspondant: '',
    donnees_telephonie: '',
    centre_cout: '',
    notes: '',
  });

  useEffect(() => {
    fetchSite();
  }, [id]);

  const fetchSite = async () => {
    if (!id) return;
    try {
      const site = await sitesApi.getById(id);
      setForm({
        code_etablissement: site.code_etablissement,
        enseigne: site.enseigne,
        adresse: site.adresse,
        ville: site.ville || '',
        code_postal: site.code_postal || '',
        pays: site.pays,
        etat_baie: site.etat_baie,
        code_correspondant: site.code_correspondant || '',
        donnees_telephonie: site.donnees_telephonie || '',
        centre_cout: site.centre_cout || '',
        notes: site.notes || '',
      });
    } catch (error) {
      console.error('Error fetching site:', error);
      Alert.alert(t('error'), 'Failed to load site');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.code_etablissement?.trim() || !form.enseigne?.trim() || !form.adresse?.trim()) {
      Alert.alert(t('error'), t('requiredField'));
      return;
    }

    if (!id) return;

    setSaving(true);
    try {
      await sitesApi.update(id, form);
      Alert.alert(t('success'), t('siteUpdated'), [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error('Error updating site:', error);
      Alert.alert(t('error'), 'Failed to update site');
    } finally {
      setSaving(false);
    }
  };

  const renderStatusOption = (status: string) => (
    <TouchableOpacity
      key={status}
      style={[
        styles.statusOption,
        form.etat_baie === status && styles.statusOptionSelected,
      ]}
      onPress={() => setForm({ ...form, etat_baie: status })}
    >
      <Text
        style={[
          styles.statusOptionText,
          form.etat_baie === status && styles.statusOptionTextSelected,
        ]}
      >
        {status}
      </Text>
    </TouchableOpacity>
  );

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

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Basic Info Section */}
          <View style={styles.sectionHeader}>
            <Ionicons name="business-outline" size={20} color="#8b5cf6" />
            <Text style={styles.sectionTitle}>Informations de base</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('establishmentCode')} *</Text>
            <TextInput
              style={styles.input}
              value={form.code_etablissement}
              onChangeText={(text) => setForm({ ...form, code_etablissement: text })}
              placeholder="Ex: ETB-001"
              placeholderTextColor="#6b7280"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('brand')} *</Text>
            <TextInput
              style={styles.input}
              value={form.enseigne}
              onChangeText={(text) => setForm({ ...form, enseigne: text })}
              placeholder="Ex: Carrefour"
              placeholderTextColor="#6b7280"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('address')} *</Text>
            <TextInput
              style={styles.input}
              value={form.adresse}
              onChangeText={(text) => setForm({ ...form, adresse: text })}
              placeholder="Ex: 123 Rue de Paris"
              placeholderTextColor="#6b7280"
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.formGroup, styles.flex1]}>
              <Text style={styles.label}>{t('city')}</Text>
              <TextInput
                style={styles.input}
                value={form.ville}
                onChangeText={(text) => setForm({ ...form, ville: text })}
                placeholder="Ex: Paris"
                placeholderTextColor="#6b7280"
              />
            </View>
            <View style={[styles.formGroup, styles.flex1, styles.marginLeft]}>
              <Text style={styles.label}>{t('postalCode')}</Text>
              <TextInput
                style={styles.input}
                value={form.code_postal}
                onChangeText={(text) => setForm({ ...form, code_postal: text })}
                placeholder="Ex: 75001"
                placeholderTextColor="#6b7280"
                keyboardType="number-pad"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('country')}</Text>
            <TextInput
              style={styles.input}
              value={form.pays}
              onChangeText={(text) => setForm({ ...form, pays: text })}
              placeholder="Ex: France"
              placeholderTextColor="#6b7280"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('bayStatus')}</Text>
            <View style={styles.statusContainer}>
              {BAY_STATUS_OPTIONS.map(renderStatusOption)}
            </View>
          </View>

          {/* Additional Info Section */}
          <View style={[styles.sectionHeader, styles.sectionMargin]}>
            <Ionicons name="information-circle-outline" size={20} color="#8b5cf6" />
            <Text style={styles.sectionTitle}>{t('additionalInfo')}</Text>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('correspondentCode')}</Text>
            <TextInput
              style={styles.input}
              value={form.code_correspondant}
              onChangeText={(text) => setForm({ ...form, code_correspondant: text })}
              placeholder="Ex: ARI"
              placeholderTextColor="#6b7280"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('telephonyData')}</Text>
            <TextInput
              style={styles.input}
              value={form.donnees_telephonie}
              onChangeText={(text) => setForm({ ...form, donnees_telephonie: text })}
              placeholder="Ex: 01 23 45 67 89"
              placeholderTextColor="#6b7280"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('costCenter')}</Text>
            <TextInput
              style={styles.input}
              value={form.centre_cout}
              onChangeText={(text) => setForm({ ...form, centre_cout: text })}
              placeholder="Ex: CC-12345"
              placeholderTextColor="#6b7280"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('notes')}</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={form.notes}
              onChangeText={(text) => setForm({ ...form, notes: text })}
              placeholder={t('notes')}
              placeholderTextColor="#6b7280"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => router.back()}
          >
            <Text style={styles.cancelButtonText}>{t('cancel')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.submitButton, saving && styles.disabledButton]}
            onPress={handleSubmit}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color="#fff" />
                <Text style={styles.submitButtonText}>{t('save')}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionMargin: {
    marginTop: 24,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    color: '#9ca3af',
    fontSize: 14,
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#1f1f3a',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#2d2d4a',
  },
  textArea: {
    minHeight: 100,
  },
  row: {
    flexDirection: 'row',
  },
  flex1: {
    flex: 1,
  },
  marginLeft: {
    marginLeft: 12,
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#1f1f3a',
    borderWidth: 1,
    borderColor: '#2d2d4a',
  },
  statusOptionSelected: {
    backgroundColor: '#8b5cf6',
    borderColor: '#8b5cf6',
  },
  statusOptionText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  statusOptionTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#2d2d4a',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#1f1f3a',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2d2d4a',
  },
  cancelButtonText: {
    color: '#9ca3af',
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {
    flex: 2,
    backgroundColor: '#8b5cf6',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.6,
  },
});
