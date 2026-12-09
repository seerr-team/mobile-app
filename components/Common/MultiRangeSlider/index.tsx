import TvMultiRangeSlider from '@app/components/Common/MultiRangeSlider/TvMultiRangeSlider';
import { SlideOverContext } from '@app/components/Common/SlideOver';
import ThemedText from '@app/components/Common/ThemedText';
import Tooltip from '@app/components/Common/Tooltip';
import useDebouncedState from '@app/hooks/useDebouncedState';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Platform, View } from 'react-native';

const THUMB_SIZE = 16;

export type MultiRangeSliderProps = {
  min: number;
  max: number;
  defaultMinValue?: number;
  defaultMaxValue?: number;
  subText?: string;
  onUpdateMin: (min: number) => void;
  onUpdateMax: (max: number) => void;
};

const TouchMultiRangeSlider = ({
  min,
  max,
  defaultMinValue,
  defaultMaxValue,
  subText,
  onUpdateMin,
  onUpdateMax,
}: MultiRangeSliderProps) => {
  const touched = useRef(false);
  const [valueMin, finalValueMin, setValueMin] = useDebouncedState(
    defaultMinValue ?? min
  );
  const [valueMax, finalValueMax, setValueMax] = useDebouncedState(
    defaultMaxValue ?? max
  );
  const [trackWidth, setTrackWidth] = useState(0);
  const { setScrollEnabled } = useContext(SlideOverContext);

  // Latest values for the pan responders, which are only created once
  const latest = useRef({ valueMin, valueMax, trackWidth, startValue: 0 });
  useEffect(() => {
    latest.current.valueMin = valueMin;
    latest.current.valueMax = valueMax;
    latest.current.trackWidth = trackWidth;
  }, [valueMin, valueMax, trackWidth]);

  const minThumb = ((valueMin - min) / (max - min)) * 100;
  const maxThumb = ((valueMax - min) / (max - min)) * 100;

  // The thumbs stay inside the track, like the web range inputs
  const travel = Math.max(trackWidth - THUMB_SIZE, 0);
  const minThumbLeft = (minThumb / 100) * travel;
  const maxThumbLeft = (maxThumb / 100) * travel;

  useEffect(() => {
    if (touched.current) {
      onUpdateMin(finalValueMin);
    }
  }, [finalValueMin, onUpdateMin]);

  useEffect(() => {
    if (touched.current) {
      onUpdateMax(finalValueMax);
    }
  }, [finalValueMax, onUpdateMax]);

  useEffect(() => {
    touched.current = false;
    setValueMax(defaultMaxValue ?? max);
    setValueMin(defaultMinValue ?? min);
  }, [defaultMinValue, defaultMaxValue, setValueMax, setValueMin, min, max]);

  const [minResponder, maxResponder] = useMemo(
    () =>
      (['min', 'max'] as const).map((thumb) =>
        PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: () => true,
          onPanResponderTerminationRequest: () => false,
          onShouldBlockNativeResponder: () => true,
          onPanResponderGrant: () => {
            setScrollEnabled(false);
            latest.current.startValue =
              thumb === 'min'
                ? latest.current.valueMin
                : latest.current.valueMax;
          },
          onPanResponderMove: (_e, gestureState) => {
            const { trackWidth, startValue, valueMin, valueMax } =
              latest.current;
            const travel = trackWidth - THUMB_SIZE;

            if (travel <= 0) {
              return;
            }

            const value = Math.round(
              startValue + (gestureState.dx / travel) * (max - min)
            );

            touched.current = true;

            if (thumb === 'min') {
              setValueMin(Math.min(Math.max(value, min), valueMax));
            } else {
              setValueMax(Math.max(Math.min(value, max), valueMin));
            }
          },
          onPanResponderRelease: () => setScrollEnabled(true),
          onPanResponderTerminate: () => setScrollEnabled(true),
        })
      ),
    [min, max, setValueMin, setValueMax, setScrollEnabled]
  );

  return (
    <View className="relative w-full">
      <View
        className="relative h-4 w-full justify-center"
        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      >
        <View className="h-2 w-full rounded-lg bg-gray-700" />
        <View
          pointerEvents="none"
          className="absolute h-2 bg-indigo-500"
          style={{
            left: minThumbLeft + THUMB_SIZE / 2,
            right: travel - maxThumbLeft + THUMB_SIZE / 2,
          }}
        />
        <Tooltip content={valueMin.toString()}>
          <View
            {...minResponder.panHandlers}
            hitSlop={16}
            className="absolute rounded-full bg-indigo-500"
            style={{
              left: minThumbLeft,
              width: THUMB_SIZE,
              height: THUMB_SIZE,
              zIndex: valueMin >= valueMax && valueMin !== min ? 30 : 10,
            }}
          />
        </Tooltip>
        <Tooltip content={valueMax}>
          <View
            {...maxResponder.panHandlers}
            hitSlop={16}
            className="absolute rounded-full bg-indigo-500"
            style={{
              left: maxThumbLeft,
              width: THUMB_SIZE,
              height: THUMB_SIZE,
              zIndex: 20,
            }}
          />
        </Tooltip>
      </View>
      {subText && (
        <View className="relative mt-2 flex w-full flex-row justify-center">
          <ThemedText className="text-sm text-gray-400">{subText}</ThemedText>
        </View>
      )}
    </View>
  );
};

export default Platform.isTV ? TvMultiRangeSlider : TouchMultiRangeSlider;
