import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StatusBar,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import { usePlaybookStore } from '../store/playbookStore';
import { PlaybookCategory, PlaybookModality, PlaybookType } from '../types/playbook';
import { COLORS } from '../theme/colors';
import { Ionicons } from '@expo/vector-icons';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreatePlaybook'>;

const PLAYBOOK_TYPES: PlaybookType[] = ['Ofensivo', 'Defensivo'];
const CATEGORIES: PlaybookCategory[] = ['U6', 'U8', 'U10', 'U12', 'U14', 'U15', 'U17', 'U18', 'Libre'];
const MODALITIES: PlaybookModality[] = ['5 vs 5', '6 vs 6', '7 vs 7', '8 vs 8'];

export const CreatePlaybookScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { createPlaybook } = usePlaybookStore();

  const [name, setName] = useState('');
  const [type, setType] = useState<PlaybookType>('Ofensivo');
  const [category, setCategory] = useState<PlaybookCategory>('Libre');
  const [modality, setModality] = useState<PlaybookModality>('5 vs 5');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      setErrorMessage('Por favor ingresa un nombre para el playbook');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage('');
      const newPlaybook = await createPlaybook({
        name,
        type,
        category,
        modality,
      });
      // Navegamos al detalle del playbook recién creado
      navigation.replace('PlaybookDetail', { playbookId: newPlaybook.id });
    } catch (error) {
      console.error(error);
      setErrorMessage('Ocurrió un error al guardar el playbook.');
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" {...({ backgroundColor: COLORS.background, translucent: true } as any)} />

      {/* Header con padding inyectado para Android */}
      <View style={[
        styles.header,
        { paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 14 : 14 }
      ]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nuevo Playbook</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Nombre */}
          <View style={styles.section}>
            <Text style={styles.label}>Nombre del Playbook</Text>
            <TextInput
              style={[styles.input, !!errorMessage && !name.trim() && styles.inputError]}
              placeholder="Ej. Redzone Spread, Blitz Defense 5v5..."
              placeholderTextColor={COLORS.textMuted}
              value={name}
              onChangeText={(val) => {
                setName(val);
                if (errorMessage) setErrorMessage('');
              }}
              autoFocus
            />
            {!!errorMessage && !name.trim() && (
              <Text style={styles.errorText}>{errorMessage}</Text>
            )}
          </View>

          {/* Tipo (Ofensivo / Defensivo) */}
          <View style={styles.section}>
            <Text style={styles.label}>Tipo de Esquema</Text>
            <View style={styles.typeSelectorRow}>
              {PLAYBOOK_TYPES.map((t) => {
                const isSelected = type === t;
                const isOffense = t === 'Ofensivo';
                return (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.typeCard,
                      isSelected && (isOffense ? styles.typeCardSelectedOffense : styles.typeCardSelectedDefense),
                    ]}
                    onPress={() => setType(t)}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={isOffense ? 'flash' : 'shield'}
                      size={24}
                      color={
                        isSelected
                          ? isOffense
                            ? COLORS.offensePrimary
                            : COLORS.defensePrimary
                          : COLORS.textMuted
                      }
                    />
                    <Text
                      style={[
                        styles.typeCardText,
                        isSelected && {
                          color: isOffense ? COLORS.offensePrimary : COLORS.defensePrimary,
                          fontWeight: '800',
                        },
                      ]}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Categoría */}
          <View style={styles.section}>
            <Text style={styles.label}>Categoría de Edad</Text>
            <View style={styles.chipsWrap}>
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, isSelected && styles.chipSelected]}
                    onPress={() => setCategory(cat)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[styles.chipText, isSelected && styles.chipTextSelected]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Modalidad */}
          <View style={styles.section}>
            <Text style={styles.label}>Modalidad de Juego</Text>
            <View style={styles.modalitiesGrid}>
              {MODALITIES.map((mod) => {
                const isSelected = modality === mod;
                return (
                  <TouchableOpacity
                    key={mod}
                    style={[styles.modalityCard, isSelected && styles.modalityCardSelected]}
                    onPress={() => setModality(mod)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.modalityCardText,
                        isSelected && styles.modalityCardTextSelected,
                      ]}
                    >
                      {mod}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Botón Guardar */}
          <TouchableOpacity
            style={[styles.saveButton, isSubmitting && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.saveButtonText}>
              {isSubmitting ? 'Guardando...' : 'Crear y Continuar'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  backButton: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  scrollContent: {
    padding: 20,
    gap: 24,
    paddingBottom: 40,
  },
  section: {
    gap: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  input: {
    backgroundColor: COLORS.cardBackground,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 14,
  },
  typeCard: {
    flex: 1,
    backgroundColor: COLORS.cardBackground,
    borderWidth: 1.5,
    borderColor: COLORS.cardBorder,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    gap: 8,
  },
  typeCardSelectedOffense: {
    borderColor: COLORS.offensePrimary,
    backgroundColor: 'rgba(0, 210, 255, 0.08)',
  },
  typeCardSelectedDefense: {
    borderColor: COLORS.defensePrimary,
    backgroundColor: 'rgba(255, 65, 108, 0.08)',
  },
  typeCardText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    backgroundColor: COLORS.cardBackground,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  chipSelected: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modalityCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.cardBackground,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalityCardSelected: {
    borderColor: COLORS.accent,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  modalityCardText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modalityCardTextSelected: {
    color: COLORS.accent,
    fontWeight: '800',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 10,
    gap: 8,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});