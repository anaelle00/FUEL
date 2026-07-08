import { theme } from '@/constants/theme';
import { useState } from 'react';
import { FC } from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { SvgProps } from 'react-native-svg';

// Imports statiques obligatoires : Metro doit connaître chaque fichier à la compilation.
// On ne peut pas faire require(`@/assets/${name}.svg`) — le bundler ne résoudrait pas les chemins dynamiques.
import BurgerIcon    from '@/assets/burger.svg';
import SandwichIcon  from '@/assets/sandwich.svg';
import SaladIcon     from '@/assets/salad.svg';
import DrinkIcon     from '@/assets/drink.svg';
import DessertIcon   from '@/assets/dessert.svg';
import BreakfastIcon from '@/assets/breakfast.svg';
import SidesIcon     from '@/assets/sides.svg';
import SushiIcon     from '@/assets/sushi.svg';

// Mapping nom de catégorie → composant SVG.
// Clé en minuscules pour correspondre à la valeur de la table categories.
const CATEGORY_ICONS: Record<string, FC<SvgProps>> = {
  burger:    BurgerIcon,
  sandwich:  SandwichIcon,
  salad:     SaladIcon,
  drink:     DrinkIcon,
  dessert:   DessertIcon,
  breakfast: BreakfastIcon,
  sides:     SidesIcon,
  sushi:     SushiIcon,
};

type Props = {
  uri: string | null | undefined;
  style: StyleProp<ViewStyle>;
  categoryName?: string | null;
};

export default function DishImage({ uri, style, categoryName }: Props) {
  const [errored, setErrored] = useState(false);

  const showImage  = Boolean(uri && !errored);
  const CategoryIcon = !showImage && categoryName
    ? CATEGORY_ICONS[categoryName.toLowerCase()]
    : undefined;

  return (
    <View style={[s.wrapper, style]}>
      {/* Fond surface : toujours visible (pendant chargement et en fallback) */}
      <View style={[StyleSheet.absoluteFill, s.bg]} />

      {/* Photo distante (priorité 1) */}
      {uri && !errored && (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
          onError={() => setErrored(true)}
        />
      )}

      {/* Icône catégorie (priorité 2 : si pas de photo ou photo en erreur) */}
      {CategoryIcon && (
        <View style={[StyleSheet.absoluteFill, s.iconContainer]}>
          <CategoryIcon width="58%" height="58%" color={theme.colors.accent} />
        </View>
      )}

      {/* Si ni photo ni icône connue : le fond surface suffit (priorité 3, neutre) */}
    </View>
  );
}

const s = StyleSheet.create({
  wrapper:       { overflow: 'hidden' },
  bg:            { backgroundColor: theme.colors.surface },
  iconContainer: { alignItems: 'center', justifyContent: 'center' },
});
