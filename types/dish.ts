export type DishCardData = {
  id:        number;
  name:      string;
  calories:  number;
  protein:   number;
  sugar:     number;
  image_url: string | null;
  brands:     { name: string } | null;
  categories: { name: string } | null;
  dish_tags:  { tags: { name: string } | null }[];
};
