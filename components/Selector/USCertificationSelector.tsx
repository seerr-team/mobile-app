import ThemedText from '@app/components/Common/ThemedText';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

interface USCertificationSelectorProps {
  type: string;
  certification?: string;
  onChange: (params: {
    certificationCountry?: string;
    certification?: string;
  }) => void;
}

const US_MOVIE_CERTIFICATIONS = ['NR', 'G', 'PG', 'PG-13', 'R', 'NC-17'];
const US_TV_CERTIFICATIONS = [
  'NR',
  'TV-Y',
  'TV-Y7',
  'TV-G',
  'TV-PG',
  'TV-14',
  'TV-MA',
];

const USCertificationSelector: React.FC<USCertificationSelectorProps> = ({
  type,
  certification,
  onChange,
}) => {
  const [selectedRatings, setSelectedRatings] = useState<string[]>(() =>
    certification ? certification.split('|') : []
  );
  const [focusedRating, setFocusedRating] = useState<string | null>(null);

  const certifications =
    type === 'movie' ? US_MOVIE_CERTIFICATIONS : US_TV_CERTIFICATIONS;

  useEffect(() => {
    if (certification) {
      setSelectedRatings(certification.split('|'));
    } else {
      setSelectedRatings([]);
    }
  }, [certification]);

  // Unlike the web, onChange is not called from the state updater: it updates
  // the router params, and React may run updaters while rendering.
  const toggleRating = (rating: string) => {
    let newSelected;

    if (selectedRatings.includes(rating)) {
      newSelected = selectedRatings.filter((r) => r !== rating);
    } else {
      newSelected = [...selectedRatings, rating];
    }

    const newCertification =
      newSelected.length > 0 ? newSelected.join('|') : undefined;

    setSelectedRatings(newSelected);
    onChange({
      certificationCountry: 'US',
      certification: newCertification,
    });
  };

  return (
    <View className="mb-4">
      <View className="flex flex-row flex-wrap gap-2">
        {certifications.map((rating) => (
          <Pressable
            key={rating}
            onPress={() => toggleRating(rating)}
            onFocus={() => setFocusedRating(rating)}
            onBlur={() => setFocusedRating(null)}
            className={`rounded-full border px-3 py-1 transition duration-300 ${
              focusedRating === rating
                ? 'scale-110 border-white'
                : 'scale-100 border-transparent'
            } ${
              selectedRatings.includes(rating) ? 'bg-indigo-600' : 'bg-gray-700'
            }`}
            accessibilityState={{ selected: selectedRatings.includes(rating) }}
          >
            <ThemedText
              className={`text-sm font-medium ${
                selectedRatings.includes(rating)
                  ? 'text-white'
                  : 'text-gray-200'
              }`}
            >
              {rating}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

export default USCertificationSelector;
