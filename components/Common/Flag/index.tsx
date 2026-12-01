import * as flags from 'country-flag-icons/string/3x2';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

const tailwindFontSizes: Record<string, number> = {
  'text-xs': 12,
  'text-sm': 14,
  'text-base': 16,
  'text-lg': 18,
  'text-xl': 20,
};

interface FlagProps {
  className?: string;
}

// Native equivalent of the `flag:XX` CSS classes of `country-flag-icons`
const Flag = ({ className = '' }: FlagProps) => {
  const classes = className.trim().split(/\s+/g);
  const code = classes.find((c) => c.startsWith('flag:'))?.slice(5);
  const xml = code
    ? (flags as Record<string, string>)[code.toUpperCase()]
    : undefined;
  const height =
    tailwindFontSizes[
      classes.find((c) => c in tailwindFontSizes) ?? 'text-base'
    ];

  return (
    <View
      className={classes
        .filter((c) => !/^(flag:|text-|leading-)/.test(c))
        .join(' ')}
    >
      {xml && <SvgXml xml={xml} width={height * 1.5} height={height} />}
    </View>
  );
};

export default Flag;
