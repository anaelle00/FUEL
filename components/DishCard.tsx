import { theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useFavorites } from '@/context/FavoritesContext';
import { DishCardData } from '@/types/dish';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import DishImage from './DishImage';

export default function DishCard({ dish }: { dish: DishCardData }) {
  const { user }           = useAuth();
  const { isFav, toggle }  = useFavorites();
  const favd               = isFav(dish.id);
  const highProtein        = dish.protein >= 20;

  const handleBookmark = () => {
    if (!user) {
      router.push('/(tabs)/profile');
      return;
    }
    toggle(dish.id);
  };

  return (
    <Pressable style={s.card} onPress={() => router.push(`/dish/${dish.id}`)}>
      <DishImage uri={dish.image_url} style={s.cardImage} categoryName={dish.categories?.name} />

      <View style={s.content}>
        <View style={s.top}>
          <View style={s.titles}>
            <Text style={s.name} numberOfLines={2}>
              {dish.name.toUpperCase()}
            </Text>
            <Text style={s.brand}>
              {dish.brands?.name ?? '?'} · {dish.categories?.name ?? '?'}
            </Text>
          </View>
          <Pressable onPress={handleBookmark} hitSlop={8}>
            <FontAwesome
              name={favd ? 'bookmark' : 'bookmark-o'}
              size={16}
              color={favd ? theme.colors.accent : theme.colors.textSecondary}
            />
          </Pressable>
        </View>

        <View style={s.macros}>
          <View style={s.macroItem}>
            <Text style={s.macroValue}>{dish.calories}</Text>
            <Text style={s.macroLabel}>CALORIES</Text>
          </View>
          <View style={s.macroDivider} />
          <View style={s.macroItem}>
            <Text style={[s.macroValue, highProtein && s.macroPositive]}>
              {dish.protein}g
            </Text>
            <Text style={[s.macroLabel, highProtein && s.macroLabelPositive]}>
              PROTEIN
            </Text>
          </View>
          <View style={s.macroDivider} />
          <View style={s.macroItem}>
            <Text style={s.macroValue}>{dish.sugar}g</Text>
            <Text style={s.macroLabel}>SUGAR</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    padding: theme.space.lg,
    gap: theme.space.md,
  },
  cardImage: {
    width: 82,
    height: 82,
    borderRadius: theme.radius.image,
    flexShrink: 0,
  },
  content:  { flex: 1, justifyContent: 'space-between' },
  top:      { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  titles:   { flex: 1, marginRight: theme.space.sm },
  name: {
    fontSize: theme.font.title,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    letterSpacing: 0.5,
  },
  brand: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 3 },

  macros:     { flexDirection: 'row', alignItems: 'center', marginTop: theme.space.sm },
  macroItem:  { flex: 1, alignItems: 'center' },
  macroDivider: { width: 1, height: 32, backgroundColor: theme.colors.border },
  macroValue: {
    fontSize: theme.font.macroValue,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  macroPositive: {
    color: theme.colors.positive,
    textShadowColor:  theme.colors.positive,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  macroLabel:         { fontSize: theme.font.caption, color: theme.colors.textSecondary, fontWeight: '700', letterSpacing: 0.8, marginTop: 2 },
  macroLabelPositive: { color: theme.colors.positive },
});
