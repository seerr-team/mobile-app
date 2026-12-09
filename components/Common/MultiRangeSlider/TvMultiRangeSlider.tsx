import type { MultiRangeSliderProps } from '@app/components/Common/MultiRangeSlider';
import ThemedText from '@app/components/Common/ThemedText';
import useDebouncedState from '@app/hooks/useDebouncedState';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  TVFocusGuideView,
  useTVEventHandler,
  View,
  type TVRemoteEvent,
} from 'react-native';

const THUMB_SIZE = 16;
const VALUE_LABEL_WIDTH = 48;

// Remote events (react-native-tvos, Android and tvOS alike): a click sends
// left/right on key up; a held key sends one longLeft/longRight key down after
// ~300 ms and a key up on release, with no repeats in between.
const KEY_DOWN = 0;
const KEY_UP = 1;

// A held key moves the thumb on a timer, with a step that grows with the
// repeats so that a long hold crosses a wide range (0-1000 votes) in a few
// seconds while a click still moves by 1.
const REPEAT_INTERVAL = 50;
const NICE_STEPS = [1, 2, 5, 10, 25, 50, 100];
const getStep = (range: number, repeat: number) => {
  const target = repeat < 10 ? 1 : repeat < 30 ? range / 100 : range / 40;

  return NICE_STEPS.reduce((step, nice) => (nice <= target ? nice : step), 1);
};

type Thumb = 'min' | 'max';

const TvMultiRangeSlider = ({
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
  const [isFocused, setFocused] = useState(false);
  const [activeThumb, setActiveThumb] = useState<Thumb>('min');

  // Latest state for the remote handler and the hold timer, which run
  // between renders
  const latest = useRef<{
    isFocused: boolean;
    activeThumb: Thumb;
    valueMin: number;
    valueMax: number;
    repeat: number;
    interval?: ReturnType<typeof setInterval>;
  }>({ isFocused: false, activeThumb: 'min', valueMin, valueMax, repeat: 0 });
  useEffect(() => {
    latest.current.valueMin = valueMin;
    latest.current.valueMax = valueMax;
  }, [valueMin, valueMax]);

  // The thumbs stay inside the track, like the web range inputs
  const travel = Math.max(trackWidth - THUMB_SIZE, 0);
  const minThumbLeft = ((valueMin - min) / (max - min)) * travel;
  const maxThumbLeft = ((valueMax - min) / (max - min)) * travel;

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
    // While the slider has the focus, new defaults can only be the echo of
    // its own debounced update, and the remote may have moved the value
    // since: resetting it would drop those clicks
    if (latest.current.isFocused) {
      return;
    }
    touched.current = false;
    setValueMax(defaultMaxValue ?? max);
    setValueMin(defaultMinValue ?? min);
  }, [defaultMinValue, defaultMaxValue, setValueMax, setValueMin, min, max]);

  // Moves the active thumb to the next multiple of the step
  const stepActiveThumb = useCallback(
    (direction: number, repeat: number) => {
      const step = getStep(max - min, repeat);
      const next = (value: number) =>
        direction > 0
          ? (Math.floor(value / step) + 1) * step
          : (Math.ceil(value / step) - 1) * step;

      touched.current = true;

      if (latest.current.activeThumb === 'min') {
        setValueMin((value) =>
          Math.min(Math.max(next(value), min), latest.current.valueMax)
        );
      } else {
        setValueMax((value) =>
          Math.max(Math.min(next(value), max), latest.current.valueMin)
        );
      }
    },
    [min, max, setValueMin, setValueMax]
  );

  const stopRepeat = useCallback(() => {
    clearInterval(latest.current.interval);
    latest.current.interval = undefined;
    latest.current.repeat = 0;
  }, []);

  useEffect(() => stopRepeat, [stopRepeat]);

  useTVEventHandler(
    useCallback(
      (event: TVRemoteEvent) => {
        // Every slider on screen gets the event
        if (!latest.current.isFocused) {
          return;
        }

        const keyAction = Number(event.eventKeyAction);

        switch (event.eventType) {
          case 'left':
          case 'right':
            if (keyAction === KEY_UP) {
              stepActiveThumb(event.eventType === 'right' ? 1 : -1, 0);
            }
            break;
          case 'longLeft':
          case 'longRight':
            if (keyAction === KEY_DOWN) {
              const direction = event.eventType === 'longRight' ? 1 : -1;
              const step = () =>
                stepActiveThumb(direction, latest.current.repeat++);

              stopRepeat();
              // The release of a long press sends no left/right event, so
              // step now in case the key is released before the first repeat
              step();
              latest.current.interval = setInterval(step, REPEAT_INTERVAL);
            } else if (keyAction === KEY_UP) {
              stopRepeat();
            }
            break;
        }
      },
      [stepActiveThumb, stopRepeat]
    )
  );

  const thumbStyle = (thumb: Thumb, left: number) => {
    const active = activeThumb === thumb;

    return [
      {
        left,
        width: THUMB_SIZE,
        height: THUMB_SIZE,
        zIndex: active ? 20 : 10,
      },
      isFocused &&
        active && {
          borderWidth: 2,
          borderColor: '#ffffff',
          transform: [{ scale: 1.5 }],
        },
    ];
  };

  const activeThumbLeft = activeThumb === 'min' ? minThumbLeft : maxThumbLeft;

  return (
    <View className="relative w-full">
      {/* Trapping left/right keeps the focus on the slider, so that those
          keys can move the thumbs */}
      <TVFocusGuideView trapFocusLeft trapFocusRight>
        <Pressable
          onFocus={() => {
            latest.current.isFocused = true;
            setFocused(true);
          }}
          onBlur={() => {
            latest.current.isFocused = false;
            stopRepeat();
            setFocused(false);
          }}
          onPress={() => {
            const thumb = latest.current.activeThumb === 'min' ? 'max' : 'min';

            latest.current.activeThumb = thumb;
            setActiveThumb(thumb);
          }}
          className="pt-7"
        >
          {isFocused && (
            <View
              className="absolute top-0"
              style={{
                width: VALUE_LABEL_WIDTH,
                left: Math.min(
                  Math.max(
                    activeThumbLeft + (THUMB_SIZE - VALUE_LABEL_WIDTH) / 2,
                    0
                  ),
                  Math.max(trackWidth - VALUE_LABEL_WIDTH, 0)
                ),
              }}
            >
              <ThemedText className="text-center text-sm font-semibold">
                {activeThumb === 'min' ? valueMin : valueMax}
              </ThemedText>
            </View>
          )}
          <View
            className="relative h-4 w-full justify-center"
            onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
          >
            <View className="h-2 w-full rounded-lg bg-gray-700" />
            <View
              className="absolute h-2 bg-indigo-500"
              style={{
                left: minThumbLeft + THUMB_SIZE / 2,
                right: travel - maxThumbLeft + THUMB_SIZE / 2,
              }}
            />
            <View
              className="absolute rounded-full bg-indigo-500"
              style={thumbStyle('min', minThumbLeft)}
            />
            <View
              className="absolute rounded-full bg-indigo-500"
              style={thumbStyle('max', maxThumbLeft)}
            />
          </View>
        </Pressable>
      </TVFocusGuideView>
      {subText && (
        <View className="relative mt-2 flex w-full flex-row justify-center">
          <ThemedText className="text-sm text-gray-400">{subText}</ThemedText>
        </View>
      )}
    </View>
  );
};

export default TvMultiRangeSlider;
