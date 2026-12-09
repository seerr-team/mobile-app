import type {
  MultiValue,
  SingleValue,
} from '@app/components/Common/AsyncSelect';
import AsyncSelect from '@app/components/Common/AsyncSelect';
import CachedImage from '@app/components/Common/CachedImage';
import LoadingSpinner from '@app/components/Common/LoadingSpinner';
import ThemedText from '@app/components/Common/ThemedText';
import Tooltip from '@app/components/Common/Tooltip';
import RegionSelector from '@app/components/RegionSelector';
import { encodeURIExtraParams } from '@app/hooks/useDiscover';
import useServerUrl from '@app/hooks/useServerUrl';
import useSettings from '@app/hooks/useSettings';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { ArrowDown, ArrowUp } from '@nandorojo/heroicons/20/solid';
import { CheckCircle } from '@nandorojo/heroicons/24/solid';
import type {
  TmdbCompanySearchResponse,
  TmdbGenre,
  TmdbKeywordSearchResponse,
} from '@server/api/themoviedb/interfaces';
// import type { UserResultsResponse } from '@server/interfaces/api/userInterfaces';
import type {
  Keyword,
  ProductionCompany,
  WatchProviderDetails,
} from '@server/models/common';
import axios from 'axios';
import orderBy from 'lodash/orderBy';
import { useEffect, useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import { Pressable, View } from 'react-native';
import useSWR from 'swr';

const messages = getSeerrMessages('components.Selector');

type SingleVal = {
  label: string;
  value: number;
};

type BaseSelectorMultiProps = {
  defaultValue?: string;
  isMulti: true;
  isDisabled?: boolean;
  onChange: (value: MultiValue<SingleVal> | null) => void;
};

type BaseSelectorSingleProps = {
  defaultValue?: string;
  isMulti?: false;
  isDisabled?: boolean;
  onChange: (value: SingleValue<SingleVal> | null) => void;
};

export const CompanySelector = ({
  defaultValue,
  isMulti,
  isDisabled,
  onChange,
}: BaseSelectorSingleProps | BaseSelectorMultiProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const [defaultDataValue, setDefaultDataValue] = useState<
    { label: string; value: number }[] | null
  >(null);

  useEffect(() => {
    const loadDefaultCompany = async (): Promise<void> => {
      if (!defaultValue) {
        return;
      }

      const response = await axios.get<ProductionCompany>(
        `${serverUrl}/api/v1/studio/${defaultValue}`
      );

      const studio = response.data;

      setDefaultDataValue([
        {
          label: studio.name ?? '',
          value: studio.id ?? 0,
        },
      ]);
    };

    loadDefaultCompany();
  }, [defaultValue, serverUrl]);

  const loadCompanyOptions = async (inputValue: string) => {
    if (inputValue === '') {
      return [];
    }

    const results = await axios.get<TmdbCompanySearchResponse>(
      `${serverUrl}/api/v1/search/company`,
      {
        params: {
          query: encodeURIExtraParams(inputValue),
        },
      }
    );

    return results.data.results.map((result) => ({
      label: result.name,
      value: result.id,
    }));
  };

  return (
    <AsyncSelect
      key={`company-selector-${defaultDataValue}`}
      isMulti={isMulti}
      isDisabled={isDisabled}
      defaultValue={defaultDataValue}
      defaultOptions
      cacheOptions
      isClearable
      noOptionsMessage={({ inputValue }) =>
        inputValue === ''
          ? intl.formatMessage(messages.starttyping)
          : intl.formatMessage(messages.nooptions)
      }
      loadOptions={loadCompanyOptions}
      placeholder={intl.formatMessage(messages.searchStudios)}
      onChange={(value) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onChange(value as any);
      }}
    />
  );
};

type GenreSelectorProps = (BaseSelectorMultiProps | BaseSelectorSingleProps) & {
  type: 'movie' | 'tv';
};

export const GenreSelector = ({
  isMulti,
  defaultValue,
  isDisabled,
  onChange,
  type,
}: GenreSelectorProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const [defaultDataValue, setDefaultDataValue] = useState<
    { label: string; value: number }[] | null
  >(null);

  useEffect(() => {
    const loadDefaultGenre = async (): Promise<void> => {
      if (!defaultValue) {
        return;
      }

      const genres = defaultValue.split(',');

      const response = await axios.get<TmdbGenre[]>(
        `${serverUrl}/api/v1/genres/${type}`
      );

      const genreData = genres
        .filter((genre) => response.data.find((gd) => gd.id === Number(genre)))
        .map((g) => response.data.find((gd) => gd.id === Number(g)))
        .map((g) => ({
          label: g?.name ?? '',
          value: g?.id ?? 0,
        }));

      setDefaultDataValue(genreData);
    };

    loadDefaultGenre();
  }, [defaultValue, type, serverUrl]);

  const loadGenreOptions = async (inputValue: string) => {
    const results = await axios.get<TmdbGenre[]>(
      `${serverUrl}/api/v1/genres/${type}`
    );

    return results.data
      .map((result) => ({
        label: result.name,
        value: result.id,
      }))
      .filter(({ label }) =>
        label.toLowerCase().includes(inputValue.toLowerCase())
      );
  };

  return (
    <AsyncSelect
      key={`genre-select-${type}-${defaultDataValue}`}
      defaultValue={isMulti ? defaultDataValue : defaultDataValue?.[0]}
      defaultOptions
      cacheOptions
      isMulti={isMulti}
      isDisabled={isDisabled}
      loadOptions={loadGenreOptions}
      placeholder={intl.formatMessage(messages.searchGenres)}
      onChange={(value) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onChange(value as any);
      }}
    />
  );
};

export const StatusSelector = ({
  isMulti,
  isDisabled,
  defaultValue,
  onChange,
}: BaseSelectorMultiProps | BaseSelectorSingleProps) => {
  const intl = useIntl();
  const [defaultDataValue, setDefaultDataValue] = useState<
    { label: string; value: number }[] | null
  >(null);

  const options = useMemo(
    () => [
      { name: intl.formatMessage(messages.returningSeries), id: 0 },
      { name: intl.formatMessage(messages.planned), id: 1 },
      { name: intl.formatMessage(messages.inProduction), id: 2 },
      { name: intl.formatMessage(messages.ended), id: 3 },
      { name: intl.formatMessage(messages.canceled), id: 4 },
      { name: intl.formatMessage(messages.pilot), id: 5 },
    ],
    [intl]
  );

  useEffect(() => {
    const loadDefaultStatus = async (): Promise<void> => {
      if (!defaultValue) {
        return;
      }
      const statuses = defaultValue.split('|');

      const statusData = options
        .filter((opt) => statuses.find((s) => Number(s) === opt.id))
        .map((o) => ({
          label: o.name,
          value: o.id,
        }));

      setDefaultDataValue(statusData);
    };

    loadDefaultStatus();
  }, [defaultValue, options]);

  const loadStatusOptions = async () => {
    return options
      .map((result) => ({
        label: result.name,
        value: result.id,
      }))
      .filter(({ label }) => label.toLowerCase());
  };

  return (
    <AsyncSelect
      key={`status-select-${defaultDataValue}`}
      defaultValue={isMulti ? defaultDataValue : defaultDataValue?.[0]}
      defaultOptions
      isMulti={isMulti}
      isDisabled={isDisabled}
      loadOptions={loadStatusOptions}
      placeholder={intl.formatMessage(messages.searchStatus)}
      onChange={(value) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onChange(value as any);
      }}
    />
  );
};

export const KeywordSelector = ({
  isMulti,
  isDisabled,
  defaultValue,
  onChange,
}: BaseSelectorMultiProps | BaseSelectorSingleProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const [selectedValue, setSelectedValue] = useState<
    MultiValue<SingleVal> | SingleValue<SingleVal> | null
  >(null);

  useEffect(() => {
    const loadDefaultKeywords = async (): Promise<void> => {
      if (!defaultValue) {
        setSelectedValue(null);
        return;
      }

      const keywords = await Promise.all(
        defaultValue.split(',').map(async (keywordId) => {
          const keyword = await axios.get<Keyword | null>(
            `${serverUrl}/api/v1/keyword/${keywordId}`
          );
          return keyword.data;
        })
      );

      const validKeywords: Keyword[] = keywords.filter(
        (keyword): keyword is Keyword => keyword !== null
      );

      const nextValue = validKeywords.map((keyword) => ({
        label: keyword.name,
        value: keyword.id,
      }));

      setSelectedValue(isMulti ? nextValue : (nextValue[0] ?? null));
    };

    loadDefaultKeywords();
  }, [defaultValue, isMulti, serverUrl]);

  const loadKeywordOptions = async (inputValue: string) => {
    const results = await axios.get<TmdbKeywordSearchResponse>(
      `${serverUrl}/api/v1/search/keyword`,
      {
        params: {
          query: encodeURIExtraParams(inputValue),
        },
      }
    );

    return results.data.results.map((result) => ({
      label: result.name,
      value: result.id,
    }));
  };

  return (
    <AsyncSelect
      isMulti={isMulti}
      isDisabled={isDisabled}
      noOptionsMessage={({ inputValue }) =>
        inputValue === ''
          ? intl.formatMessage(messages.starttyping)
          : intl.formatMessage(messages.nooptions)
      }
      value={selectedValue}
      loadOptions={loadKeywordOptions}
      placeholder={intl.formatMessage(messages.searchKeywords)}
      onChange={(value) => {
        setSelectedValue(value);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onChange(value as any);
      }}
    />
  );
};

type WatchProviderSelectorProps = {
  type: 'movie' | 'tv';
  region?: string;
  activeProviders?: number[];
  onChange: (region: string, value: number[]) => void;
};

export const WatchProviderSelector = ({
  type,
  onChange,
  region,
  activeProviders,
}: WatchProviderSelectorProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const { currentSettings } = useSettings();
  const [showMore, setShowMore] = useState(false);
  const [isShowMoreFocused, setShowMoreFocused] = useState(false);
  const [focusedProvider, setFocusedProvider] = useState<number | null>(null);
  const [watchRegion, setWatchRegion] = useState(
    region
      ? region
      : currentSettings.discoverRegion
        ? currentSettings.discoverRegion
        : 'US'
  );
  const [activeProvider, setActiveProvider] = useState<number[]>(
    activeProviders ?? []
  );
  const { data, isLoading } = useSWR<WatchProviderDetails[]>(
    `${serverUrl}/api/v1/watchproviders/${
      type === 'movie' ? 'movies' : 'tv'
    }?watchRegion=${watchRegion}`
  );

  useEffect(() => {
    onChange(watchRegion, activeProvider);
    // removed onChange as a dependency as we only need to call it when the value(s) change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProvider, watchRegion]);

  const orderedData = useMemo(() => {
    if (!data) {
      return [];
    }

    return orderBy(data, ['display_priority'], ['asc']);
  }, [data]);

  const toggleProvider = (id: number) => {
    if (activeProvider.includes(id)) {
      setActiveProvider(activeProvider.filter((p) => p !== id));
    } else {
      setActiveProvider([...activeProvider, id]);
    }
  };

  const showMoreColorClass = isShowMoreFocused ? 'text-white' : 'text-gray-400';

  const initialProviders = orderedData.slice(0, 24);
  const otherProviders = orderedData.slice(24);

  const renderProvider = (provider: WatchProviderDetails) => {
    const isActive = activeProvider.includes(provider.id);
    const isFocused = focusedProvider === provider.id;
    return (
      <View
        className="p-1"
        style={{ width: '16.66%' }}
        key={`prodiver-${provider.id}`}
      >
        <Tooltip content={provider.name}>
          <Pressable
            className={`relative aspect-square rounded-lg border transition duration-300 ${
              isActive ? 'bg-gray-600' : 'bg-gray-700'
            } ${
              isFocused
                ? 'scale-110 border-white'
                : isActive
                  ? 'scale-100 border-indigo-500'
                  : 'scale-100 border-gray-500'
            }`}
            onPress={() => toggleProvider(provider.id)}
            onFocus={() => setFocusedProvider(provider.id)}
            onBlur={() => setFocusedProvider(null)}
            accessibilityLabel={provider.name}
            accessibilityState={{ selected: isActive }}
          >
            <View className="relative m-2 flex-1">
              <CachedImage
                type="tmdb"
                src={`https://image.tmdb.org/t/p/original${provider.logoPath}`}
                alt=""
                contentFit="contain"
                style={{ width: '100%', height: '100%', borderRadius: 8 }}
              />
            </View>
            {isActive && (
              <View
                pointerEvents="none"
                className="absolute -left-1 -top-1 flex items-center justify-center opacity-90"
              >
                <CheckCircle color="#e0e7ff" width={24} height={24} />
              </View>
            )}
          </Pressable>
        </Tooltip>
      </View>
    );
  };

  return (
    <>
      <RegionSelector
        value={watchRegion}
        name="watchRegion"
        onChange={(_name, value) => {
          if (value !== watchRegion) {
            setActiveProvider([]);
          }
          setWatchRegion(value);
        }}
        disableAll
        watchProviders
      />
      {isLoading ? (
        <LoadingSpinner size={20} />
      ) : (
        <View>
          <View className="-m-1 flex flex-row flex-wrap">
            {initialProviders.map(renderProvider)}
            {showMore && otherProviders.map(renderProvider)}
          </View>
          {otherProviders.length > 0 && (
            <Pressable
              className="relative mt-4 flex flex-row items-center justify-center gap-2"
              onPress={() => setShowMore(!showMore)}
              onFocus={() => setShowMoreFocused(true)}
              onBlur={() => setShowMoreFocused(false)}
            >
              <View className="h-0.5 flex-1 bg-gray-600" />
              {showMore ? (
                <>
                  <ArrowUp
                    className={showMoreColorClass}
                    width={16}
                    height={16}
                  />
                  <ThemedText className={`text-sm ${showMoreColorClass}`}>
                    {intl.formatMessage(messages.showless)}
                  </ThemedText>
                  <ArrowUp
                    className={showMoreColorClass}
                    width={16}
                    height={16}
                  />
                </>
              ) : (
                <>
                  <ArrowDown
                    className={showMoreColorClass}
                    width={16}
                    height={16}
                  />
                  <ThemedText className={`text-sm ${showMoreColorClass}`}>
                    {intl.formatMessage(messages.showmore)}
                  </ThemedText>
                  <ArrowDown
                    className={showMoreColorClass}
                    width={16}
                    height={16}
                  />
                </>
              )}
              <View className="h-0.5 flex-1 bg-gray-600" />
            </Pressable>
          )}
        </View>
      )}
    </>
  );
};

// export const UserSelector = ({
//   isMulti,
//   isDisabled,
//   defaultValue,
//   onChange,
// }: BaseSelectorMultiProps | BaseSelectorSingleProps) => {
//   const intl = useIntl();
//   const [defaultDataValue, setDefaultDataValue] = useState<
//     { label: string; value: number }[] | null
//   >(null);
//
//   useEffect(() => {
//     const loadUsers = async (): Promise<void> => {
//       if (!defaultValue) {
//         return;
//       }
//
//       const users = defaultValue.split(',');
//
//       const res = await axios.get(
//         `${serverUrl}/api/v1/user?includeIds=${encodeURIComponent(defaultValue)}`
//       );
//       const response: UserResultsResponse = res.data;
//
//       const genreData = users
//         .filter((u) => response.results.find((user) => user.id === Number(u)))
//         .map((u) => response.results.find((user) => user.id === Number(u)))
//         .map((u) => ({
//           label: u?.displayName ?? '',
//           value: u?.id ?? 0,
//         }));
//
//       setDefaultDataValue(genreData);
//     };
//
//     loadUsers();
//   }, [defaultValue]);
//
//   const loadUserOptions = async (inputValue: string) => {
//     const res = await axios.get(
//       `${serverUrl}/api/v1/user${inputValue ? `?q=${encodeURIComponent(inputValue)}` : ''}`
//     );
//     const results: UserResultsResponse = res.data;
//
//     return results.results
//       .map((result) => ({
//         label: result.displayName,
//         value: result.id,
//       }))
//       .filter(({ label }) =>
//         label.toLowerCase().includes(inputValue.toLowerCase())
//       );
//   };
//
//   return (
//     <AsyncSelect
//       key={`user-select-${defaultDataValue}`}
//       defaultValue={isMulti ? defaultDataValue : defaultDataValue?.[0]}
//       defaultOptions
//       cacheOptions
//       isMulti={isMulti}
//       isDisabled={isDisabled}
//       loadOptions={loadUserOptions}
//       placeholder={intl.formatMessage(messages.searchUsers)}
//       onChange={(value) => {
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         onChange(value as any);
//       }}
//     />
//   );
// };

export { default as USCertificationSelector } from './USCertificationSelector';
