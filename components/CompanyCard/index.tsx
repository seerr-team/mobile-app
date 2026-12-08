import CachedImage from '@app/components/Common/CachedImage';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';

interface CompanyCardProps {
  name: string;
  image: string;
  url: string;
}

const CompanyCard = ({ image, url, name }: CompanyCardProps) => {
  const [isFocused, setFocused] = useState(false);

  return (
    <Link href={url} asChild>
      <Pressable
        className={`h-32 w-56 overflow-hidden rounded-xl border border-gray-700 bg-gray-700 p-8 transition duration-300 focus:border-indigo-500 ${
          isFocused ? 'scale-105' : 'scale-100'
        }`}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <CachedImage
          type="tmdb"
          src={image}
          alt=""
          style={{ width: '100%', height: '100%' }}
          contentFit="contain"
          placeholderContentFit="contain"
        />
      </Pressable>
    </Link>
  );
};

export default CompanyCard;
