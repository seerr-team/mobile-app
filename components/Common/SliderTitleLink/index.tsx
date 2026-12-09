import ThemedText from '@app/components/Common/ThemedText';
import { ArrowRightCircle } from '@nandorojo/heroicons/24/outline';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

interface SliderTitleLinkProps {
  title: string;
  href: string;
  className?: string;
}

const SliderTitleLink = ({ title, href, className }: SliderTitleLinkProps) => {
  const [isFocused, setFocused] = useState(false);
  const colorClass = isFocused ? 'text-indigo-400' : 'text-white';

  return (
    <Link href={href} asChild>
      <Pressable
        className={className}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <View
          className={`flex min-w-0 flex-row items-center gap-2 transition duration-300 ${
            isFocused ? 'scale-110' : 'scale-100'
          }`}
          style={{ transformOrigin: 'left' }}
        >
          <ThemedText className={`truncate text-2xl font-bold ${colorClass}`}>
            {title}
          </ThemedText>
          <ArrowRightCircle className={colorClass} />
        </View>
      </Pressable>
    </Link>
  );
};

export default SliderTitleLink;
