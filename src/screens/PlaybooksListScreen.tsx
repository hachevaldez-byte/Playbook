import React, { useEffect, useState, useRef } from 'react';
import {
  FlatList,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  StatusBar,
  Platform,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import { usePlaybookStore } from '../store/playbookStore';
import { Playbook } from '../types/playbook';
import { COLORS } from '../theme/colors';
import { ConfirmationModal } from '../components/common/ConfirmationModal';
import { Ionicons } from '@expo/vector-icons';
import { setupSafeInterstitial, SafeInterstitialManager } from '../services/adMobService';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'PlaybooksList'>;

export const PlaybooksListScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { playbooks, isLoading, loadPlaybooks, deletePlaybook } = usePlaybookStore();
  const [selectedPlaybookToDelete, setSelectedPlaybookToDelete] = useState<Playbook | null>(null);

  // --- LÓGICA DE ANUNCIOS SEGURA (AdMob) ---
  const adManagerRef = useRef<SafeInterstitialManager | null>(null);

  useEffect(() => {
    const manager = setupSafeInterstitial();
    adManagerRef.current = manager;

    return () => {
      manager.destroy();
    };
  }, []);

  const handleCreateNew = () => {
    if (adManagerRef.current) {
      adManagerRef.current.show(() => {
        navigation.navigate('CreatePlaybook');
      });
    } else {
      navigation.navigate('CreatePlaybook');
    }
  };
  // ----------------------------------

  useEffect(() => {
    loadPlaybooks();
  }, [loadPlaybooks]);

  const handleDeleteConfirm = async () => {
    if (selectedPlaybookToDelete) {
      await deletePlaybook(selectedPlaybookToDelete.id);
      setSelectedPlaybookToDelete(null);
    }
  };

  const renderPlaybookCard = ({ item }: { item: Playbook }) => {
    const isOffense = item.type === 'Ofensivo';
    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('PlaybookDetail', { playbookId: item.id })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.typeBadgeContainer}>
            <View
              style={[
                styles.typePill,
                { backgroundColor: isOffense ? 'rgba(0, 210, 255, 0.15)' : 'rgba(255, 65, 108, 0.15)' },
              ]}
            >
              <Ionicons
                name={isOffense ? 'shield-outline' : 'shield-half-outline'}
                size={14}
                color={isOffense ? COLORS.offensePrimary : COLORS.defensePrimary}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.typePillText,
                  { color: isOffense ? COLORS.offensePrimary : COLORS.defensePrimary },
                ]}
              >
                {item.type.toUpperCase()}
              </Text>
            </View>

            <View style={styles.categoryPill}>
              <Text style={styles.categoryPillText}>{item.category}</Text>
            </View>

            <View style={styles.modalityPill}>
              <Text style={styles.modalityPillText}>{item.modality}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.deleteIconButton}
            onPress={(e) => {
              e.stopPropagation();
              setSelectedPlaybookToDelete(item);
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>

        <Text style={styles.cardTitle}>{item.name}</Text>

        <View style={styles.cardFooter}>
          <View style={styles.playsCountBadge}>
            <Ionicons name="football-outline" size={14} color={COLORS.accent} />
            <Text style={styles.playsCountText}>
              {item.plays?.length || 0} {item.plays?.length === 1 ? 'jugada' : 'jugadas'}
            </Text>
          </View>

          <View style={styles.openActionRow}>
            <Text style={styles.openActionText}>Abrir</Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" {...({ backgroundColor: COLORS.background, translucent: true } as any)} />

      <View style={[
        styles.header, 
        { paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 16 : 16 }
      ]}>
        <View style={styles.headerLeftRow}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.headerAppIcon}
            resizeMode="contain"
          />
          <View>
            <Text style={styles.headerSubtitle}>FLAG FOOTBALL TACTICS</Text>
            <Text style={styles.headerTitle}>PLAYBOOK FLAG</Text>
          </View>
        </View>
        {/* Aquí conectamos la creación con el anuncio */}
        <TouchableOpacity
          style={styles.createButton}
          onPress={handleCreateNew}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.createButtonText}>Nuevo</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={playbooks}
        keyExtractor={(item) => item.id}
        renderItem={renderPlaybookCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBg}>
                <Ionicons name="book-outline" size={48} color={COLORS.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No hay playbooks aún</Text>
              <Text style={styles.emptySubtitle}>
                Crea tu primer playbook para organizar tus jugadas ofensivas y defensivas.
              </Text>
              {/* Aquí también conectamos el anuncio en el estado vacío */}
              <TouchableOpacity
                style={styles.emptyCreateButton}
                onPress={handleCreateNew}
              >
                <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                <Text style={styles.emptyCreateButtonText}>Crear Playbook</Text>
              </TouchableOpacity>
            </View>
          ) : undefined
        }
      />

      <ConfirmationModal
        visible={!!selectedPlaybookToDelete}
        title="¿Eliminar Playbook?"
        message={`Se eliminará "${selectedPlaybookToDelete?.name}" junto con todas sus jugadas diseñadas. Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        cancelText="Conservar"
        isDestructive={true}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setSelectedPlaybookToDelete(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  headerLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerAppIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: COLORS.accent,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 6,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  listContent: {
    padding: 20,
    gap: 16,
  },
  card: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  typeBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  typePillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  categoryPill: {
    backgroundColor: COLORS.surfaceHighlight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modalityPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modalityPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  deleteIconButton: {
    padding: 6,
    borderRadius: 8,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingTop: 12,
  },
  playsCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  playsCountText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  openActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  openActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 30,
  },
  emptyIconBg: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.cardBackground,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyCreateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 14,
    gap: 8,
  },
  emptyCreateButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});