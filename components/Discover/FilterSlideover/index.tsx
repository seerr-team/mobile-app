import Button from '@app/components/Common/Button';
import DateInput from '@app/components/Common/DateInput';
import MultiRangeSlider from '@app/components/Common/MultiRangeSlider';
import SlideOver from '@app/components/Common/SlideOver';
import ThemedText from '@app/components/Common/ThemedText';
import type { FilterOptions } from '@app/components/Discover/constants';
import { countActiveFilters } from '@app/components/Discover/constants';
import LanguageSelector from '@app/components/LanguageSelector';
import {
  CompanySelector,
  GenreSelector,
  KeywordSelector,
  StatusSelector,
  USCertificationSelector,
  WatchProviderSelector,
} from '@app/components/Selector';
import useSettings from '@app/hooks/useSettings';
import {
  useBatchUpdateQueryParams,
  useUpdateQueryParams,
} from '@app/hooks/useUpdateQueryParams';
import getSeerrMessages from '@app/utils/getSeerrMessages';
import { XCircle } from '@nandorojo/heroicons/24/outline';
import { useIntl } from 'react-intl';
import { TVFocusGuideView, View } from 'react-native';

const messages = getSeerrMessages('components.Discover.FilterSlideover');

type FilterSlideoverProps = {
  show: boolean;
  onClose: () => void;
  type: 'movie' | 'tv';
  currentFilters: FilterOptions;
  sortOptions?: React.ReactNode;
};

const FilterSlideover = ({
  show,
  onClose,
  type,
  currentFilters,
  sortOptions,
}: FilterSlideoverProps) => {
  const intl = useIntl();
  const { currentSettings } = useSettings();
  const updateQueryParams = useUpdateQueryParams({});
  const batchUpdateQueryParams = useBatchUpdateQueryParams({});

  const dateGte =
    type === 'movie' ? 'primaryReleaseDateGte' : 'firstAirDateGte';
  const dateLte =
    type === 'movie' ? 'primaryReleaseDateLte' : 'firstAirDateLte';

  return (
    <SlideOver
      show={show}
      title={intl.formatMessage(messages.filters)}
      subText={intl.formatMessage(messages.activefilters, {
        count: countActiveFilters(currentFilters),
      })}
      onClose={() => onClose()}
    >
      <View className="flex flex-col gap-4">
        {sortOptions}
        <View className="mt-4">
          <ThemedText className="mb-2 text-lg font-semibold">
            {intl.formatMessage(
              type === 'movie' ? messages.releaseDate : messages.firstAirDate
            )}
          </ThemedText>
          {/* TV: entering the row focuses "From" (or the last focused input)
              rather than whichever input is closest to the previous focus */}
          <TVFocusGuideView autoFocus>
            <View className="relative z-40 flex flex-row gap-2">
              <View className="flex flex-1 flex-col">
                <ThemedText className="mb-2">
                  {intl.formatMessage(messages.from)}
                </ThemedText>
                <DateInput
                  value={currentFilters[dateGte] ?? null}
                  onChange={(value) => {
                    updateQueryParams(dateGte, value);
                  }}
                />
              </View>
              <View className="flex flex-1 flex-col">
                <ThemedText className="mb-2">
                  {intl.formatMessage(messages.to)}
                </ThemedText>
                <DateInput
                  value={currentFilters[dateLte] ?? null}
                  onChange={(value) => {
                    updateQueryParams(dateLte, value);
                  }}
                />
              </View>
            </View>
          </TVFocusGuideView>
        </View>
        {type === 'movie' && (
          <>
            <ThemedText className="text-lg font-semibold">
              {intl.formatMessage(messages.studio)}
            </ThemedText>
            <TVFocusGuideView autoFocus>
              <CompanySelector
                defaultValue={currentFilters.studio}
                onChange={(value) => {
                  updateQueryParams('studio', value?.value.toString());
                }}
              />
            </TVFocusGuideView>
          </>
        )}
        <ThemedText className="text-lg font-semibold">
          {intl.formatMessage(messages.genres)}
        </ThemedText>
        {/* TV: these selectors remount when the URL echoes their value (they
            are keyed on it), so the focus guide gives the focus back to the
            new select instead of the top of the panel */}
        <TVFocusGuideView autoFocus>
          <GenreSelector
            type={type}
            defaultValue={currentFilters.genre}
            isMulti
            onChange={(value) => {
              updateQueryParams('genre', value?.map((v) => v.value).join(','));
            }}
          />
        </TVFocusGuideView>
        {type === 'tv' && (
          <>
            <ThemedText className="text-lg font-semibold">
              {intl.formatMessage(messages.status)}
            </ThemedText>
            <TVFocusGuideView autoFocus>
              <StatusSelector
                defaultValue={currentFilters.status}
                isMulti
                onChange={(value) => {
                  updateQueryParams(
                    'status',
                    value?.map((v) => v.value).join('|')
                  );
                }}
              />
            </TVFocusGuideView>
          </>
        )}
        <ThemedText className="text-lg font-semibold">
          {intl.formatMessage(messages.keywords)}
        </ThemedText>
        <KeywordSelector
          defaultValue={currentFilters.keywords}
          isMulti
          onChange={(value) => {
            updateQueryParams('keywords', value?.map((v) => v.value).join(','));
          }}
        />
        <ThemedText className="text-lg font-semibold">
          {intl.formatMessage(messages.excludeKeywords)}
        </ThemedText>
        <KeywordSelector
          defaultValue={currentFilters.excludeKeywords}
          isMulti
          onChange={(value) => {
            updateQueryParams(
              'excludeKeywords',
              value?.map((v) => v.value).join(',')
            );
          }}
        />
        <ThemedText className="text-lg font-semibold">
          {intl.formatMessage(messages.originalLanguage)}
        </ThemedText>
        <LanguageSelector
          value={currentFilters.language}
          serverValue={currentSettings.originalLanguage}
          isUserSettings
          setFieldValue={(_key, value) => {
            updateQueryParams('language', value);
          }}
        />
        <ThemedText className="text-lg font-semibold">
          {intl.formatMessage(messages.certification)}
        </ThemedText>
        <USCertificationSelector
          type={type}
          certification={currentFilters.certification}
          onChange={(params) => {
            batchUpdateQueryParams(params);
          }}
        />
        <ThemedText className="text-lg font-semibold">
          {intl.formatMessage(messages.runtime)}
        </ThemedText>
        <View className="relative z-0">
          <MultiRangeSlider
            min={0}
            max={400}
            onUpdateMin={(min) => {
              updateQueryParams(
                'withRuntimeGte',
                min !== 0 && Number(currentFilters.withRuntimeLte) !== 400
                  ? min.toString()
                  : undefined
              );
            }}
            onUpdateMax={(max) => {
              updateQueryParams(
                'withRuntimeLte',
                max !== 400 && Number(currentFilters.withRuntimeGte) !== 0
                  ? max.toString()
                  : undefined
              );
            }}
            defaultMaxValue={
              currentFilters.withRuntimeLte
                ? Number(currentFilters.withRuntimeLte)
                : undefined
            }
            defaultMinValue={
              currentFilters.withRuntimeGte
                ? Number(currentFilters.withRuntimeGte)
                : undefined
            }
            subText={intl.formatMessage(messages.runtimeText, {
              minValue: currentFilters.withRuntimeGte ?? 0,
              maxValue: currentFilters.withRuntimeLte ?? 400,
            })}
          />
        </View>
        <ThemedText className="text-lg font-semibold">
          {intl.formatMessage(messages.tmdbuserscore)}
        </ThemedText>
        <View className="relative z-0">
          <MultiRangeSlider
            min={1}
            max={10}
            defaultMaxValue={
              currentFilters.voteAverageLte
                ? Number(currentFilters.voteAverageLte)
                : undefined
            }
            defaultMinValue={
              currentFilters.voteAverageGte
                ? Number(currentFilters.voteAverageGte)
                : undefined
            }
            onUpdateMin={(min) => {
              updateQueryParams(
                'voteAverageGte',
                min !== 1 && Number(currentFilters.voteAverageLte) !== 10
                  ? min.toString()
                  : undefined
              );
            }}
            onUpdateMax={(max) => {
              updateQueryParams(
                'voteAverageLte',
                max !== 10 && Number(currentFilters.voteAverageGte) !== 1
                  ? max.toString()
                  : undefined
              );
            }}
            subText={intl.formatMessage(messages.ratingText, {
              minValue: currentFilters.voteAverageGte ?? 1,
              maxValue: currentFilters.voteAverageLte ?? 10,
            })}
          />
        </View>
        <ThemedText className="text-lg font-semibold">
          {intl.formatMessage(messages.tmdbuservotecount)}
        </ThemedText>
        <View className="relative z-0">
          <MultiRangeSlider
            min={0}
            max={1000}
            defaultMaxValue={
              currentFilters.voteCountLte
                ? Number(currentFilters.voteCountLte)
                : undefined
            }
            defaultMinValue={
              currentFilters.voteCountGte
                ? Number(currentFilters.voteCountGte)
                : undefined
            }
            onUpdateMin={(min) => {
              updateQueryParams(
                'voteCountGte',
                min !== 0 && Number(currentFilters.voteCountLte) !== 1000
                  ? min.toString()
                  : undefined
              );
            }}
            onUpdateMax={(max) => {
              updateQueryParams(
                'voteCountLte',
                max !== 1000 && Number(currentFilters.voteCountGte) !== 0
                  ? max.toString()
                  : undefined
              );
            }}
            subText={intl.formatMessage(messages.voteCount, {
              minValue: currentFilters.voteCountGte ?? 0,
              maxValue: currentFilters.voteCountLte ?? 1000,
            })}
          />
        </View>
        <ThemedText className="text-lg font-semibold">
          {intl.formatMessage(messages.streamingservices)}
        </ThemedText>
        <WatchProviderSelector
          type={type}
          region={currentFilters.watchRegion}
          activeProviders={
            currentFilters.watchProviders?.split('|').map((v) => Number(v)) ??
            []
          }
          onChange={(region, providers) => {
            if (providers.length) {
              batchUpdateQueryParams({
                watchRegion: region,
                watchProviders: providers.join('|'),
              });
            } else {
              batchUpdateQueryParams({
                watchRegion: undefined,
                watchProviders: undefined,
              });
            }
          }}
        />
        <View className="pt-4">
          <Button
            className="flex w-full flex-row items-center justify-center gap-2"
            buttonType="ghost"
            disabled={Object.keys(currentFilters).length === 0}
            onClick={() => {
              const copyCurrent = Object.assign({}, currentFilters);
              (
                Object.keys(copyCurrent) as (keyof typeof currentFilters)[]
              ).forEach((k) => {
                copyCurrent[k] = undefined;
              });
              batchUpdateQueryParams(copyCurrent);
              onClose();
            }}
          >
            <XCircle color="#ffffff" width={20} height={20} />
            <ThemedText>{intl.formatMessage(messages.clearfilters)}</ThemedText>
          </Button>
        </View>
      </View>
    </SlideOver>
  );
};

export default FilterSlideover;
