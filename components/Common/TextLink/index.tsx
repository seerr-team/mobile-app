import ThemedText from '@app/components/Common/ThemedText';
import type { Href } from 'expo-router';
import { Link } from 'expo-router';
import type { StyleProp, TextStyle } from 'react-native';
import { Platform, Pressable } from 'react-native';

interface TextLinkProps {
  href: Href;
  className?: string;
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
}

// Pressable instead of Link to handle TV focus states
const TextLink = ({ href, className = '', style, children }: TextLinkProps) => {
  if (!Platform.isTV) {
    return (
      <Link href={href} className={className} style={style}>
        {children}
      </Link>
    );
  }

  const classes = className.split(/\s+/g);
  const colorClass =
    classes.find((c) => c.match(/^text-\w+-\d+$/)) ?? 'text-gray-400';
  const otherClasses = classes.filter((c) => c !== colorClass).join(' ');

  return (
    <Link href={href} asChild>
      <Pressable>
        {({ focused }) => (
          <ThemedText
            className={`${otherClasses} ${
              focused ? 'text-indigo-400' : colorClass
            }`}
          >
            {children}
          </ThemedText>
        )}
      </Pressable>
    </Link>
  );
};

export default TextLink;
