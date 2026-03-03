import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { sitesApi, Site } from '../../src/api/sites';
import { useLanguage } from '../../src/contexts/LanguageContext';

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

        {/* Quick Stats */}
        <Text style={styles.sectionTitle}>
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
});
