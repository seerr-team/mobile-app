import CachedImage from '@app/components/Common/CachedImage';
import ThemedText from '@app/components/Common/ThemedText';
import { withProperties } from '@app/utils/typeHelpers';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

interface GenreCardProps {
  name: string;
  image: string;
  url: string;
  canExpand?: boolean;
}

const GenreCard = ({ image, url, name, canExpand = false }: GenreCardProps) => {
  const [isFocused, setFocused] = useState(false);

  return (
    <Link href={url} asChild>
      <Pressable
        className={`h-32 ${
          canExpand ? 'w-full' : 'w-56'
        } overflow-hidden rounded-xl border border-gray-700 bg-gray-700 transition duration-300 focus:border-indigo-500 ${
          isFocused ? 'scale-105' : 'scale-100'
        }`}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <View className="absolute z-10 flex h-full w-full items-center justify-center">
          <ThemedText className="truncate whitespace-normal text-center text-2xl font-bold text-white">
            {name}
          </ThemedText>
        </View>
        <CachedImage
          type="tmdb"
          src={image}
          alt=""
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          placeholderContentFit="cover"
        />
      </Pressable>
    </Link>
  );
};

const GenreCardPlaceholder = () => {
  return (
    <View
      className={`relative h-32 w-56 rounded-xl bg-gray-700 sm:h-40 sm:w-72`}
    />
  );
};

export default withProperties(GenreCard, { Placeholder: GenreCardPlaceholder });
