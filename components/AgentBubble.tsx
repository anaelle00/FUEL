import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { theme } from '@/constants/theme';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const STORAGE_KEY = 'fuel_agent_opened';

export type AgentFilters = {
  categories?:   string[];
  brands?:       string[];
  tags?:         string[];
  calories_max?: number;
  protein_min?:  number;
  sugar_max?:    number;
};

type Props = {
  onApply: (filters: AgentFilters) => void;
};

export default function AgentBubble({ onApply }: Props) {
  const [visible, setVisible]   = useState(false);
  const [query, setQuery]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);

  // 0 = fermé, 1 = ouvert
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((val) => {
      if (!val) {
        openPanel();
        AsyncStorage.setItem(STORAGE_KEY, '1');
      }
    });
  }, []);

  const openPanel = () => {
    anim.setValue(0);
    setVisible(true);
    Animated.spring(anim, {
      toValue: 1,
      tension: 280,
      friction: 22,
      useNativeDriver: true,
    }).start();
  };

  const closePanel = () => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 160,
      useNativeDriver: true,
    }).start(() => {
      setVisible(false);
      setErrorMsg(null);
    });
  };

  const handleSend = async () => {
    const q = query.trim();
    if (!q || loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.functions.invoke('search-filters', {
        body: { query: q },
      });
      if (error) {
        const status = (error as { context?: Response }).context?.status;
        if (status === 429) {
          setErrorMsg('Too many requests, try again in a moment.');
          return;
        }
        throw error;
      }
      onApply(data as AgentFilters);
      setQuery('');
      closePanel();
      Keyboard.dismiss();
    } catch {
      setErrorMsg("Couldn't understand that, try rephrasing.");
    } finally {
      setLoading(false);
    }
  };

  const panelAnimStyle = {
    opacity: anim,
    transform: [
      { scale:      anim.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] }) },
      { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [14, 0]  }) },
    ],
  };

  return (
    /*
     * KeyboardAvoidingView couvre tout l'écran (absoluteFill) avec pointerEvents="box-none"
     * pour ne pas bloquer les touches vers la FlatList.
     * behavior="padding" (iOS) : ajoute un paddingBottom égal à la hauteur du clavier,
     * ce qui comprime le flex container intérieur et repousse la bulle vers le haut.
     */
    <KeyboardAvoidingView
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View pointerEvents="box-none" style={s.anchor}>

        {visible && (
          /*
           * Animation d'expansion depuis l'icône :
           * - scale 0.82→1 : le panneau grandit depuis une taille réduite
           * - translateY 14→0 : il monte légèrement depuis la position de l'icône
           * - opacity 0→1 : apparition douce
           * Le panneau est ancré en bas-à-droite (alignItems: 'flex-end' du parent),
           * donc visuellement la transformation semble partir de l'icône en dessous.
           */
          <Animated.View style={[s.panel, panelAnimStyle]}>
            <View style={s.panelHeader}>
              <Text style={s.panelTitle}>What are you craving?</Text>
              <Pressable onPress={closePanel} hitSlop={10}>
                <FontAwesome name="times" size={15} color={theme.colors.textSecondary} />
              </Pressable>
            </View>

            <View style={s.inputRow}>
              <TextInput
                ref={inputRef}
                style={s.input}
                placeholder="Describe your craving…"
                placeholderTextColor={theme.colors.textSecondary}
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={handleSend}
                returnKeyType="send"
                editable={!loading}
                autoFocus
              />
              <Pressable
                style={[s.sendBtn, (!query.trim() || loading) && s.sendBtnDisabled]}
                onPress={handleSend}
                disabled={loading || !query.trim()}
              >
                {loading
                  ? <ActivityIndicator size="small" color={theme.colors.bg} />
                  : <FontAwesome name="arrow-right" size={13} color={theme.colors.bg} />
                }
              </Pressable>
            </View>

            {errorMsg ? <Text style={s.error}>{errorMsg}</Text> : null}
          </Animated.View>
        )}

        <Pressable
          style={s.bubble}
          onPress={() => (visible ? closePanel() : openPanel())}
        >
          <FontAwesome name="comment" size={21} color={theme.colors.bg} />
        </Pressable>

      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  // Conteneur flex qui pousse la bulle en bas-à-droite.
  // Flex 1 + justify/align flex-end = l'espace vide est en haut-à-gauche,
  // la bulle reste collée en bas-à-droite.
  anchor: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    paddingRight: theme.space.lg,
    paddingBottom: theme.space.lg,
  },

  // Panneau : fond anthracite + signature orange (bordure + lueur)
  panel: {
    width: 284,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1.5,
    borderColor: theme.colors.accent,
    padding: theme.space.md,
    marginBottom: theme.space.sm,
    // Lueur orange iOS (shadowColor ignoré sur Android)
    shadowColor:  theme.colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius:  14,
    elevation: 10,
  },

  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.space.sm,
  },

  // Titre en orange = signature immédiate sans alourdir le fond
  panelTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.accent,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },

  // Champ de saisie : fond bg (plus sombre que surface) pour contraste lisible
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radius.btn,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    paddingHorizontal: theme.space.md,
    paddingVertical: 10,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },

  // Bouton envoi orange
  sendBtn: {
    width: 38,
    height: 38,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.35 },

  error: {
    marginTop: theme.space.sm,
    fontSize: 12,
    color: theme.colors.accent,
    fontStyle: 'italic',
  },

  // Icône ronde orange avec lueur assortie
  bubble: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor:  theme.colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius:  10,
    elevation: 8,
  },
});
