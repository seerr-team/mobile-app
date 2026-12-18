import SimpleSelect from '@app/components/Common/SimpleSelect';
import ThemedText from '@app/components/Common/ThemedText';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import React, { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';

const messages = getSeerrMessages('components.QuotaSelector');

interface QuotaSelectorProps {
  mediaType: 'movie' | 'tv';
  defaultDays?: number;
  defaultLimit?: number;
  dayOverride?: number;
  limitOverride?: number;
  dayFieldName: string;
  limitFieldName: string;
  isDisabled?: boolean;
  onChange: (fieldName: string, value: number) => void;
}

const QuotaSelector = ({
  mediaType,
  dayFieldName,
  limitFieldName,
  defaultDays = 7,
  defaultLimit = 0,
  dayOverride,
  limitOverride,
  isDisabled = false,
  onChange,
}: QuotaSelectorProps) => {
  const initialDays = defaultDays ?? 7;
  const initialLimit = defaultLimit ?? 0;
  const [quotaDays, setQuotaDays] = useState(initialDays);
  const [quotaLimit, setQuotaLimit] = useState(initialLimit);
  const intl = useIntl();

  useEffect(() => {
    onChange(dayFieldName, quotaDays);
  }, [dayFieldName, onChange, quotaDays]);

  useEffect(() => {
    onChange(limitFieldName, quotaLimit);
  }, [limitFieldName, onChange, quotaLimit]);

  const options = [
    { label: intl.formatMessage(messages.unlimited), value: '0' },
    ...[...Array(100)].map((_item, i) => ({
      label: `${i + 1}`,
      value: `${i + 1}`,
    })),
  ];

  return (
    <View className={`${isDisabled ? 'opacity-50' : ''}`}>
      <ThemedText className="leading-[44px]">
        {intl.formatMessage(
          mediaType === 'movie' ? messages.movieRequests : messages.tvRequests,
          {
            quotaLimit: (
              <View key="quotaLimit" className="h-2.5 w-36 justify-center">
                <SimpleSelect
                  data={options}
                  value={`${limitOverride ?? quotaLimit}`}
                  onChange={(item) => setQuotaLimit(Number(item.value))}
                  disabled={isDisabled}
                  style={{ height: 35 }}
                />
              </View>
            ),
            quotaDays: (
              <View key="quotaDays" className="h-2.5 w-36 justify-center">
                <SimpleSelect
                  data={options}
                  value={`${dayOverride ?? quotaDays}`}
                  onChange={(item) => setQuotaDays(Number(item.value))}
                  disabled={isDisabled}
                  style={{ height: 35 }}
                />
              </View>
            ),
            movies: intl.formatMessage(messages.movies, { count: quotaLimit }),
            seasons: intl.formatMessage(messages.seasons, {
              count: quotaLimit,
            }),
            days: intl.formatMessage(messages.days, { count: quotaDays }),
            quotaUnits: function quotaUnits(msg) {
              return limitOverride || quotaLimit ? (
                <React.Fragment key="quotaUnits">{msg}</React.Fragment>
              ) : null;
            },
          }
        )}
      </ThemedText>
    </View>
  );
};

export default React.memo(QuotaSelector);
