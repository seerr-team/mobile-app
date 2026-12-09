import SliderTitleLink from '@app/components/Common/SliderTitleLink';
import { sliderTitles } from '@app/components/Discover/constants';
import RequestCard, {
  Placeholder as RequestCardPlaceholder,
} from '@app/components/RequestCard';
import Slider from '@app/components/Slider';
import useServerUrl from '@app/hooks/useServerUrl';
import { VisibilitySensor } from '@futurejj/react-native-visibility-sensor';
import type { RequestResultsResponse } from '@server/interfaces/api/requestInterfaces';
import { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';
import { View } from 'react-native';
import useSWR from 'swr';

export interface RecentRequestsSliderProps {
  lastRefresh?: Date;
}

const RecentRequestsSlider = ({ lastRefresh }: RecentRequestsSliderProps) => {
  const serverUrl = useServerUrl();
  const intl = useIntl();
  const [isVisible, setIsVisible] = useState(false);
  const [hasBeenVisible, setHasBeenVisible] = useState(false);
  const {
    data: requests,
    error: requestError,
    mutate,
  } = useSWR<RequestResultsResponse>(
    isVisible || hasBeenVisible
      ? serverUrl + '/api/v1/request?filter=all&take=10&sort=added&skip=0'
      : null,
    {
      revalidateOnMount: true,
    }
  );

  useEffect(() => {
    if (requests && !hasBeenVisible) {
      setHasBeenVisible(true);
    }
  }, [requests, hasBeenVisible]);

  useEffect(() => {
    mutate();
  }, [lastRefresh, mutate]);

  if (requests && requests.results.length === 0 && !requestError) {
    return null;
  }

  return (
    <VisibilitySensor onChange={setIsVisible}>
      <View className="mt-2 px-4">
        <SliderTitleLink
          title={intl.formatMessage(sliderTitles.recentrequests)}
          href="/requests?filter=all"
          className="py-4"
        />
      </View>
      <Slider
        sliderKey="requests"
        isLoading={!requests}
        items={(requests?.results ?? []).map((request) => (
          <RequestCard
            key={`request-slider-item-${request.id}`}
            request={request}
          />
        ))}
        placeholder={<RequestCardPlaceholder />}
      />
    </VisibilitySensor>
  );
};

export default RecentRequestsSlider;
